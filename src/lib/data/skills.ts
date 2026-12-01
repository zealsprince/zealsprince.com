import type { Level } from './proficiency'

export type SkillLevel = 'exceptional' | 'outstanding' | 'advanced' | 'good' | 'basic'

export interface Skill {
  name: string
  level: SkillLevel
  category: string
  /** Key into SKILL_ICONS in skill-icons.ts. */
  icon?: string
  /** Where I used it: the jobs, and the names I make things under */
  used?: string[]
}

export const SKILL_LEVELS: Record<SkillLevel, Level> = {
  exceptional: { label: 'Exceptional', tier: 5 },
  outstanding: { label: 'Outstanding', tier: 4 },
  advanced: { label: 'Advanced', tier: 3 },
  good: { label: 'Good', tier: 2 },
  basic: { label: 'Basic', tier: 1 },
}

/** Display order. A category with no skills is skipped rather than shown empty. */
export const SKILL_CATEGORY_ORDER = [
  'Languages',
  'Web',
  'Styling',
  'Database',
  'DevOps',
  'Hypervisors',
  'Tools',
  'Management',
  'Monitoring',
  'ML/AI',
  'Creative',
  'Mobile',
]

/** Order of the "used on" filter: the work first, newest first, then the projects. */
export const SKILL_PLACE_ORDER = [
  'OEC',
  'Savages Corp',
  'Entreport',
  'Tenacity Cloud',
  'Frontio',
  'MOP',
  'rox',
  'Hivecom',
  'Lethal Company',
  'zealsprince',
  'Catlinman',
  'This site',
]

export const SKILLS: Skill[] = [

  // Languages
  { name: 'Go', level: 'exceptional', category: 'Languages', icon: 'go', used: ['Savages Corp', 'Tenacity Cloud'] },
  { name: 'Python', level: 'exceptional', category: 'Languages', icon: 'python', used: ['Tenacity Cloud', 'MOP', 'Catlinman'] },
  { name: 'TypeScript', level: 'exceptional', category: 'Languages', icon: 'typescript', used: ['Tenacity Cloud', 'Hivecom', 'This site'] },
  { name: 'JavaScript', level: 'exceptional', category: 'Languages', icon: 'javascript', used: ['Tenacity Cloud', 'Frontio'] },
  { name: 'C#', level: 'exceptional', category: 'Languages', icon: 'csharp', used: ['Lethal Company'] },
  { name: 'Java', level: 'outstanding', category: 'Languages', icon: 'java', used: ['Tenacity Cloud', 'Catlinman'] },
  { name: 'Lua', level: 'exceptional', category: 'Languages', icon: 'lua', used: ['Catlinman'] },
  { name: 'PHP', level: 'exceptional', category: 'Languages', icon: 'php', used: ['Frontio'] },
  { name: 'Bash/Zsh', level: 'exceptional', category: 'Languages', icon: 'bash', used: ['OEC', 'Savages Corp', 'Entreport', 'Tenacity Cloud', 'Frontio', 'MOP', 'Hivecom', 'zealsprince', 'Catlinman'] },
  { name: 'Deno', level: 'outstanding', category: 'Languages', icon: 'deno', used: ['Hivecom'] },
  { name: 'C++', level: 'outstanding', category: 'Languages', icon: 'cplusplus', used: ['Catlinman'] },
  { name: 'Rust', level: 'advanced', category: 'Languages', icon: 'rust', used: ['rox'] },
  { name: 'Dart', level: 'advanced', category: 'Languages', icon: 'dart', used: ['Catlinman'] },
  { name: 'Ruby', level: 'advanced', category: 'Languages', icon: 'ruby', used: ['Catlinman'] },
  { name: 'Crystal', level: 'advanced', category: 'Languages', icon: 'default', used: ['Catlinman'] },
  { name: 'Elm', level: 'advanced', category: 'Languages', icon: 'default', used: ['Catlinman'] },
  { name: 'Haxe', level: 'advanced', category: 'Languages', icon: 'default', used: ['Catlinman'] },

  // Web
  { name: 'Vue.js', level: 'exceptional', category: 'Web', icon: 'vue', used: ['Tenacity Cloud', 'Hivecom'] },
  { name: 'React', level: 'exceptional', category: 'Web', icon: 'react', used: ['Savages Corp', 'Entreport'] },
  { name: 'Next.js', level: 'exceptional', category: 'Web', icon: 'nextjs', used: ['Entreport'] },
  { name: 'Node.js', level: 'exceptional', category: 'Web', icon: 'nodejs', used: ['Tenacity Cloud'] },
  { name: 'Electron', level: 'advanced', category: 'Web', icon: 'electron', used: ['Catlinman'] },
  { name: 'Three.js', level: 'advanced', category: 'Web', icon: 'threejs', used: ['This site'] },
  { name: 'p5.js', level: 'outstanding', category: 'Web', icon: 'p5js', used: ['Catlinman'] },
  { name: 'Flask', level: 'exceptional', category: 'Web', icon: 'flask', used: ['MOP', 'Catlinman'] },
  { name: 'Sanic', level: 'outstanding', category: 'Web', icon: 'python', used: ['Catlinman'] },

  // Styling
  { name: 'CSS/SCSS', level: 'exceptional', category: 'Styling', icon: 'css', used: ['Tenacity Cloud', 'This site'] },
  { name: 'Tailwind', level: 'exceptional', category: 'Styling', icon: 'tailwind', used: ['Savages Corp', 'Entreport'] },
  { name: 'Bootstrap', level: 'good', category: 'Styling', icon: 'bootstrap', used: ['MOP'] },

  // Database
  { name: 'PostgreSQL', level: 'exceptional', category: 'Database', icon: 'postgresql', used: ['Tenacity Cloud', 'Hivecom'] },
  { name: 'Supabase', level: 'exceptional', category: 'Database', icon: 'supabase', used: ['Hivecom'] },
  { name: 'MongoDB', level: 'outstanding', category: 'Database', icon: 'mongodb', used: ['Catlinman'] },
  { name: 'GraphQL', level: 'outstanding', category: 'Database', icon: 'graphql', used: ['Tenacity Cloud'] },
  { name: 'ClickHouse', level: 'exceptional', category: 'Database', icon: 'clickhouse', used: ['Savages Corp'] },
  { name: 'ElasticSearch', level: 'good', category: 'Database', icon: 'elasticsearch', used: ['Tenacity Cloud'] },
  { name: 'ChromaDB', level: 'good', category: 'Database', icon: 'database' },
  { name: 'AWS RDS', level: 'outstanding', category: 'Database', icon: 'aws', used: ['OEC', 'Savages Corp', 'Tenacity Cloud'] },
  { name: 'DynamoDB', level: 'exceptional', category: 'Database', icon: 'aws', used: ['OEC', 'Tenacity Cloud'] },
  { name: 'AWS S3', level: 'exceptional', category: 'Database', icon: 'aws', used: ['OEC', 'Tenacity Cloud'] },
  { name: 'Redis', level: 'outstanding', category: 'Database', icon: 'redis', used: ['OEC', 'Savages Corp', 'Entreport'] },
  { name: 'Parquet', level: 'exceptional', category: 'Database', icon: 'parquet' },
  { name: 'AWS DMS', level: 'advanced', category: 'Database', icon: 'aws', used: ['OEC', 'Savages Corp'] },

  // DevOps
  { name: 'Docker', level: 'exceptional', category: 'DevOps', icon: 'docker', used: ['Hivecom'] },
  { name: 'Kubernetes', level: 'outstanding', category: 'DevOps', icon: 'kubernetes', used: ['zealsprince', 'Catlinman'] },
  { name: 'Nginx', level: 'outstanding', category: 'DevOps', icon: 'nginx', used: ['OEC', 'zealsprince', 'Catlinman'] },
  { name: 'Apache', level: 'good', category: 'DevOps', icon: 'apache', used: ['Frontio'] },
  { name: 'Terraform', level: 'outstanding', category: 'DevOps', icon: 'terraform', used: ['OEC', 'Tenacity Cloud'] },
  { name: 'AWS CDK', level: 'outstanding', category: 'DevOps', icon: 'aws', used: ['Savages Corp'] },
  { name: 'GitHub Actions', level: 'exceptional', category: 'DevOps', icon: 'githubactions', used: ['Tenacity Cloud', 'Hivecom'] },
  { name: 'Concourse CI', level: 'outstanding', category: 'DevOps', icon: 'concourse', used: ['MOP'] },
  { name: 'Jenkins', level: 'advanced', category: 'DevOps', icon: 'jenkins', used: ['OEC'] },

  // Hypervisors
  { name: 'AWS', level: 'exceptional', category: 'Hypervisors', icon: 'aws', used: ['OEC', 'Savages Corp', 'Tenacity Cloud'] },
  { name: 'Fly.io', level: 'exceptional', category: 'Hypervisors', icon: 'flyio', used: ['Savages Corp', 'zealsprince', 'Catlinman'] },
  { name: 'Vercel', level: 'outstanding', category: 'Hypervisors', icon: 'vercel', used: ['Entreport'] },
  { name: 'DigitalOcean', level: 'exceptional', category: 'Hypervisors', icon: 'digitalocean', used: ['MOP', 'zealsprince', 'Catlinman'] },
  { name: 'Azure', level: 'advanced', category: 'Hypervisors', icon: 'azure', used: ['Tenacity Cloud'] },
  { name: 'GCP', level: 'good', category: 'Hypervisors', icon: 'gcp', used: ['Tenacity Cloud'] },

  // Tools
  { name: 'Postman', level: 'outstanding', category: 'Tools', icon: 'postman' },
  { name: 'Insomnia', level: 'outstanding', category: 'Tools', icon: 'insomnia' },
  { name: 'OpenAPI', level: 'outstanding', category: 'Tools', icon: 'openapi', used: ['Savages Corp'] },
  { name: 'WebSockets', level: 'outstanding', category: 'Tools', icon: 'websockets', used: ['Savages Corp', 'Hivecom', 'zealsprince'] },
  { name: 'Kafka', level: 'advanced', category: 'Tools', icon: 'kafka', used: ['Savages Corp'] },
  { name: 'AWS SQS', level: 'good', category: 'Tools', icon: 'sqs', used: ['OEC', 'Tenacity Cloud'] },
  { name: 'AWS Lambda', level: 'exceptional', category: 'Tools', icon: 'aws', used: ['OEC', 'Tenacity Cloud'] },
  { name: 'AWS API Gateway', level: 'exceptional', category: 'Tools', icon: 'aws', used: ['Tenacity Cloud'] },
  { name: 'AWS Cognito', level: 'exceptional', category: 'Tools', icon: 'aws', used: ['Tenacity Cloud'] },
  { name: 'Stripe', level: 'outstanding', category: 'Tools', icon: 'stripe', used: ['OEC', 'Savages Corp', 'Entreport', 'Tenacity Cloud'] },

  // Management
  { name: 'Trello', level: 'exceptional', category: 'Management', icon: 'trello', used: ['Frontio', 'MOP', 'Catlinman'] },
  { name: 'Jira', level: 'exceptional', category: 'Management', icon: 'jira', used: ['OEC', 'Tenacity Cloud'] },
  { name: 'Asana', level: 'outstanding', category: 'Management', icon: 'asana', used: ['Tenacity Cloud'] },
  { name: 'YouTrack', level: 'exceptional', category: 'Management', icon: 'youtrack', used: ['Savages Corp'] },

  // Monitoring
  { name: 'Grafana', level: 'exceptional', category: 'Monitoring', icon: 'grafana', used: ['Savages Corp', 'MOP'] },
  { name: 'DataDog', level: 'outstanding', category: 'Monitoring', icon: 'datadog', used: ['OEC', 'Tenacity Cloud'] },
  { name: 'CloudWatch', level: 'outstanding', category: 'Monitoring', icon: 'cloudwatch', used: ['OEC', 'Savages Corp', 'Tenacity Cloud'] },

  // ML/AI
  { name: 'PyTorch', level: 'good', category: 'ML/AI', icon: 'pytorch', used: ['zealsprince'] },
  { name: 'TensorFlow', level: 'good', category: 'ML/AI', icon: 'tensorflow', used: ['zealsprince'] },
  { name: 'Diffusers', level: 'advanced', category: 'ML/AI', icon: 'diffusers', used: ['zealsprince'] },
  { name: 'Transformers', level: 'advanced', category: 'ML/AI', icon: 'transformers', used: ['zealsprince'] },

  // Creative
  { name: 'Blender', level: 'exceptional', category: 'Creative', icon: 'blender', used: ['Lethal Company', 'zealsprince', 'Catlinman'] },
  { name: 'Unity', level: 'exceptional', category: 'Creative', icon: 'unity', used: ['Lethal Company', 'zealsprince', 'Catlinman'] },
  { name: 'Unreal Engine', level: 'good', category: 'Creative', icon: 'unreal', used: ['zealsprince', 'Catlinman'] },
  { name: 'Godot', level: 'advanced', category: 'Creative', icon: 'godot', used: ['zealsprince', 'Catlinman'] },
  { name: 'LOVE2D', level: 'outstanding', category: 'Creative', icon: 'love2d', used: ['zealsprince', 'Catlinman'] },
  { name: 'Adobe CC', level: 'exceptional', category: 'Creative', icon: 'adobe', used: ['zealsprince', 'Catlinman'] },
  { name: 'Figma', level: 'advanced', category: 'Creative', icon: 'figma', used: ['OEC', 'Savages Corp', 'Tenacity Cloud', 'Hivecom', 'zealsprince', 'Catlinman'] },

  // Mobile
  { name: 'Flutter', level: 'outstanding', category: 'Mobile', icon: 'flutter', used: ['zealsprince'] },
  { name: 'Cordova', level: 'advanced', category: 'Mobile', icon: 'cordova', used: ['Catlinman'] },
  { name: 'Expo', level: 'advanced', category: 'Mobile', icon: 'expo', used: ['Savages Corp'] },
]
