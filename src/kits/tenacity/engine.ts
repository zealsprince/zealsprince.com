// A port of the Violation Engine's evaluator, from the Go in
// lambda-go/internal/ctrl/insight/violations.go. It keeps the original's
// control flow, quirks included, so a rule reads here the way it ran there.
// DATE and VERSION are left out: they need the clock and a version parser, and
// neither adds anything to a demo.

export type TokenKind = 'field' | 'type' | 'operator' | 'value' | 'join'

export interface Token {
  text: string
  kind: TokenKind
}

export interface Step {
  depth: number
  text: string
  /** Set on the step that decided this branch */
  hit?: boolean
}

export interface Verdict {
  violation: boolean
  error?: string
  steps: Step[]
}

type Fields = Record<string, unknown>

const TYPES = new Set(['MISSING', 'EXISTS', 'BOOLEAN', 'STRING', 'NUMBER', 'DATE', 'VERSION', 'ARRAY', 'MAP'])
const JOINS = new Set(['AND', 'OR'])

// Operators that are followed by a field to descend into, not a value
const DESCENDS = new Set(['FOR_EACH', 'FOR_ALL', 'WHERE', 'CONTAINS'])

/** Split on whitespace, keeping a quoted run as one token. Stands in for shlex. */
export function split(expression: string): string[] {
  const tokens: string[] = []
  const pattern = /"([^"]*)"|'([^']*)'|(\S+)/g

  for (const match of expression.matchAll(pattern))
    tokens.push(match[1] ?? match[2] ?? match[3])

  return tokens
}

/** Label each token by the job it does, for colouring. Never throws. */
export function classify(expression: string): Token[] {
  const out: Token[] = []

  // What the next token is expected to be
  let expect: 'head' | 'operator' | 'descent' | 'value' | 'type' = 'head'
  let owner = ''

  for (const text of split(expression)) {
    if (JOINS.has(text)) {
      out.push({ text, kind: 'join' })
      expect = 'head'
      continue
    }

    if (TYPES.has(text) && expect !== 'value') {
      out.push({ text, kind: 'type' })
      owner = text
      expect = text === 'MISSING' || text === 'EXISTS' ? 'type' : 'operator'
      continue
    }

    if (expect === 'operator') {
      out.push({ text, kind: 'operator' })

      // A string CONTAINS takes a value, a map CONTAINS takes a field
      const descends = DESCENDS.has(text) && owner !== 'STRING'
      expect = descends ? 'descent' : 'value'
      continue
    }

    if (expect === 'value') {
      out.push({ text, kind: 'value' })
      expect = 'type'
      continue
    }

    out.push({ text, kind: 'field' })
    expect = 'type'
  }

  return out
}

function show(value: unknown): string {
  const text = JSON.stringify(value)
  if (text === undefined)
    return 'nothing'

  return text.length > 48 ? `${text.slice(0, 45)}...` : text
}

function isMap(value: unknown): value is Fields {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

// Go's strconv.ParseBool, which is why a rule can say FALSE or false
function parseBool(token: string): boolean {
  if (['1', 't', 'T', 'TRUE', 'true', 'True'].includes(token))
    return true

  if (['0', 'f', 'F', 'FALSE', 'false', 'False'].includes(token))
    return false

  throw new Error(`BOOLEAN expression value parsing failed: "${token}"`)
}

function parseCount(token: string, owner: string, operator: string): number {
  const count = Number(token)
  if (!Number.isInteger(count))
    throw new Error(`${owner} ${operator} expression value parsing failed: "${token}"`)

  return count
}

// One comparison shared by every HAS_LENGTH variant on strings, arrays and maps
function lengthCheck(operator: string, length: number, count: number): boolean | undefined {
  switch (operator) {
    case 'HAS_LENGTH':
      return length === count

    case 'HAS_LENGTH_GREATER_THAN':
      return length > count

    case 'HAS_LENGTH_GREATER_EQUALS_THAN':
      return length >= count

    case 'HAS_LENGTH_LESS_THAN':
      return length < count

    case 'HAS_LENGTH_LESS_EQUALS_THAN':
      return length <= count

    default:
      return undefined
  }
}

function stringCheck(operator: string, value: string, token: string): boolean | undefined {
  // INSENSITIVE_ folds both sides, then runs the plain operator
  if (operator.startsWith('INSENSITIVE_'))
    return stringCheck(operator.slice('INSENSITIVE_'.length), value.toLowerCase(), token.toLowerCase())

  switch (operator) {
    case 'IS':
      return value === token

    case 'IS_NOT':
      return value !== token

    case 'CONTAINS':
      return value.includes(token)

    case 'NOT_CONTAINS':
      return !value.includes(token)

    case 'BEGINS_WITH':
      return value.startsWith(token)

    case 'NOT_BEGINS_WITH':
      return !value.startsWith(token)

    case 'ENDS_WITH':
      return value.endsWith(token)

    case 'NOT_ENDS_WITH':
      return !value.endsWith(token)

    default:
      return undefined
  }
}

function numberCheck(operator: string, value: number, given: number): boolean | undefined {
  switch (operator) {
    case 'IS':
      return value === given

    case 'IS_NOT':
      return value !== given

    case 'IS_GREATER_THAN':
      return value > given

    case 'IS_GREATER_EQUALS_THAN':
      return value >= given

    case 'IS_LESS_THAN':
      return value < given

    case 'IS_LESS_EQUALS_THAN':
      return value <= given

    default:
      return undefined
  }
}

/** True means the resource is in violation. */
function evaluate(expression: string, fields: Fields, selected: string, steps: Step[], depth: number): boolean {
  const note = (text: string, hit?: boolean) => steps.push({ depth, text, hit })

  let tokens = split(expression)

  // The first AND or OR splits the statement in two and each half starts
  // over. No precedence and no brackets: it reads left to right.
  for (const [index, token] of tokens.entries()) {
    if (!JOINS.has(token))
      continue

    const left = tokens.slice(0, index).join(' ')
    const right = tokens.slice(index + 1).join(' ')

    note(`${token} splits the rule in two`)

    const first = evaluate(left, fields, '', steps, depth + 1)

    if (token === 'AND' && !first) {
      note('The left side passed, so AND stops here')
      return false
    }

    if (token === 'OR' && first) {
      note('The left side hit, so OR stops here', true)
      return true
    }

    return evaluate(right, fields, '', steps, depth + 1)
  }

  if (tokens.length === 0)
    throw new Error('no expression found')

  if (selected === '') {
    // No field handed in, so the rule has to open with one
    if (tokens[0] === 'EXISTS')
      return true

    if (TYPES.has(tokens[0]))
      throw new Error('missing entry point field selection in expression')

    selected = tokens[0]
    tokens = tokens.slice(1)

    if (tokens.length === 0)
      throw new Error('no expression found')
  }
  else if (tokens[0] === selected) {
    tokens = tokens.slice(1)
  }

  const present = fields[selected] !== undefined && fields[selected] !== null

  if (tokens[0] === 'MISSING') {
    note(`${selected} is ${present ? 'there' : 'missing'}`, !present)
    return !present
  }

  if (tokens[0] === 'EXISTS') {
    note(`${selected} ${present ? 'exists' : 'is missing'}`, present)
    return present
  }

  if (!(selected in fields)) {
    note(`No field named ${selected}, nothing to check`)
    return false
  }

  note(`Select ${selected}: ${show(fields[selected])}`)

  const stack: unknown[] = [fields[selected]]

  while (tokens.length > 0) {
    let type = tokens[0]
    tokens = tokens.slice(1)

    while (stack.length > 0) {
      const top = stack.pop()

      switch (type) {
        case 'MISSING': {
          if (isMap(top) || Array.isArray(top))
            return false

          const empty = top === null || top === undefined || top === '' || top === 'null' || top === 'nil'

          if (typeof top !== 'string')
            return top === null || top === undefined

          if (empty) {
            note('The value is empty, which counts as missing', true)
            return true
          }

          break
        }

        case 'EXISTS': {
          if (isMap(top) || Array.isArray(top))
            return true

          // Only a string gets this far in the original. A number or a
          // boolean here falls through as a pass, which I kept.
          if (typeof top === 'string' && top !== '' && top !== 'null' && top !== 'nil')
            return true

          break
        }

        case 'BOOLEAN': {
          if (typeof top !== 'boolean')
            throw new Error(`BOOLEAN type evaluated field (${selected}) is not a boolean`)

          if (tokens.length < 2)
            throw new Error('missing expression: BOOLEAN [EXPRESSION] [VALUE]')

          const [operator, token] = tokens
          tokens = tokens.slice(2)

          const given = parseBool(token)
          if (operator !== 'IS')
            throw new Error(`unrecognized BOOLEAN expression: ${operator}`)

          const hit = top === given
          note(`BOOLEAN IS ${token}: ${show(top)} ${hit ? 'matches' : 'does not match'}`, hit)

          if (hit)
            return true

          break
        }

        case 'STRING': {
          if (typeof top !== 'string')
            throw new Error(`STRING type evaluated field (${selected}) is not a string, value is ${show(top)}`)

          if (tokens.length < 2)
            throw new Error('missing expression: STRING [EXPRESSION] [VALUE]')

          const [operator, token] = tokens
          tokens = tokens.slice(2)

          const length = operator.startsWith('HAS_LENGTH')
            ? lengthCheck(operator, top.length, parseCount(token, 'STRING', operator))
            : undefined

          const hit = length ?? stringCheck(operator, top, token)
          if (hit === undefined)
            throw new Error(`unrecognized STRING expression: ${operator}`)

          note(`STRING ${operator} ${token}: ${show(top)} ${hit ? 'matches' : 'does not match'}`, hit)

          if (hit)
            return true

          break
        }

        case 'NUMBER': {
          if (typeof top !== 'number')
            throw new Error(`NUMBER type evaluated field (${selected}) is not a number, value is ${show(top)}`)

          if (tokens.length < 2)
            throw new Error('missing expression: NUMBER [EXPRESSION] [VALUE]')

          const [operator, token] = tokens
          tokens = tokens.slice(2)

          const given = Number.parseFloat(token)
          if (Number.isNaN(given))
            throw new Error(`NUMBER expression value parsing failed: "${token}"`)

          const hit = numberCheck(operator, top, given)
          if (hit === undefined)
            throw new Error(`unrecognized NUMBER expression: ${operator}`)

          note(`NUMBER ${operator} ${token}: ${top} ${hit ? 'matches' : 'does not match'}`, hit)

          if (hit)
            return true

          break
        }

        case 'ARRAY': {
          if (!Array.isArray(top))
            throw new Error(`ARRAY type evaluated field (${selected}) is not an array, value is ${show(top)}`)

          if (tokens.length === 0)
            throw new Error('missing expression: ARRAY [EXPRESSION]')

          const operator = tokens[0]
          tokens = tokens.slice(1)

          if (operator === 'FOR_EACH' || operator === 'FOR_ALL') {
            if (tokens.length === 0)
              throw new Error(`missing further expressions: ARRAY ${operator} [FIELD] [TYPE EXPRESSION]`)

            const all = operator === 'FOR_ALL'
            note(`${operator} over ${top.length} ${top.length === 1 ? 'entry' : 'entries'}`)

            for (const [index, entry] of top.entries()) {
              // An array of objects names the field to read in each one. An
              // array of plain values is checked value by value.
              const result = isMap(entry)
                ? evaluate(tokens.slice(1).join(' '), entry, tokens[0], steps, depth + 1)
                : evaluate(tokens.join(' '), { [index]: entry }, String(index), steps, depth + 1)

              if (all && !result)
                return false

              if (!all && result)
                return true
            }

            return all
          }

          if (tokens.length === 0)
            throw new Error(`missing expression value: ARRAY ${operator} [VALUE]`)

          const token = tokens[0]
          tokens = tokens.slice(1)

          const hit = lengthCheck(operator, top.length, parseCount(token, 'ARRAY', operator))
          if (hit === undefined)
            throw new Error(`unrecognized ARRAY expression: ${operator}`)

          note(`ARRAY ${operator} ${token}: it holds ${top.length}`, hit)

          if (hit)
            return true

          break
        }

        case 'MAP': {
          if (!isMap(top))
            throw new Error(`MAP type evaluated field (${selected}) is not a map, value is ${show(top)}`)

          if (tokens.length < 2)
            throw new Error('missing expression: MAP [EXPRESSION] [VALUE]')

          const [operator, token] = tokens
          tokens = tokens.slice(2)

          if (operator === 'WHERE' || operator === 'CONTAINS') {
            if (token in top) {
              if (tokens.length === 0)
                throw new Error('missing further expressions: MAP CONTAINS [FIELD] [TYPE EXPRESSION]')

              note(`Step into ${token}: ${show(top[token])}`)

              // The nested value goes on the stack and the next type token
              // is read against it, without leaving this loop
              stack.push(top[token])
              type = tokens[0]
              tokens = tokens.slice(1)
              break
            }

            if (tokens[0] === 'MISSING') {
              note(`${token} is missing`, true)
              return true
            }

            if (tokens[0] === 'EXISTS') {
              note(`${token} is missing`)
              return false
            }

            throw new Error(`MAP selected (${selected}) does not contain a value for field '${token}'`)
          }

          const hit = lengthCheck(operator, Object.keys(top).length, parseCount(token, 'MAP', operator))
          if (hit === undefined)
            throw new Error(`unrecognized MAP expression: ${operator}`)

          note(`MAP ${operator} ${token}: it holds ${Object.keys(top).length}`, hit)

          if (hit)
            return true

          break
        }

        case 'DATE':
        case 'VERSION':
          throw new Error(`${type} is part of the language, but not of this port`)

        default:
          throw new Error(`invalid type token '${type}'`)
      }
    }
  }

  return false
}

/** Run one rule against one resource and keep the reasoning. */
export function run(expression: string, resource: Fields): Verdict {
  const steps: Step[] = []

  try {
    return { violation: evaluate(expression.trim(), resource, '', steps, 0), steps }
  }
  catch (error) {
    return { violation: false, error: (error as Error).message, steps }
  }
}
