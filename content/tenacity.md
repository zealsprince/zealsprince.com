---
title: Tenacity - Cloud Security and Cost in One Place
navigation: Tenacity
heading: Tenacity
description: The cloud security and cost company I co-founded in 2020 and spent three years building as its principal architect. Two products, CTRL and Tenacity AI, on a Go platform with a rule language of its own. It wound down in 2023.
image: /og/tenacity.jpg
date: 2026-12-01
scene: none
order: 10
category: Work
style: tenacity
kit: tenacity
---

Tenacity was a cloud security and cost management company. I co-founded it in 2020 and spent three years as its principal architect, writing a large part of the back end myself. It raised a $3M seed round, shipped two products to customers including NASDAQ, eVestment and La-Z-Boy, and wound down in 2023.

::stats{items: [{value: '3', label: 'Years, 2020 to 2023'}, {value: '7,540', label: 'Commits across nine repositories'}, {value: '141', label: 'Go Lambda functions'}, {value: '419', label: 'Security rules for AWS and Azure'}], accent: tenacity}::

The code is private and the product is offline, so this page is where it lives now: the screens, how the platform was put together, and the parts of it that were mine.

## CTRL

CTRL was the first product and the larger of the two. It took an inventory of everything running in a customer's AWS and Azure accounts, scanned it against a set of security rules, and mapped the results onto compliance frameworks: NIST SP 800-53 and 800-171, NIST CSF, SOC 2, HIPAA, PCI, ISO 27001, GDPR and the CIS benchmarks. Billing sat beside all of that, with spend, forecasts and savings recommendations drawn from the same data.

::tenacity-tour{product: ctrl}::

The screens come from my own board of the product. Account numbers, resource ids and addresses are covered.

## How it was put together

The platform was Go on AWS Lambda with PostgreSQL behind it, and Terraform describing all of it. Data moved one way through five stages.

::tenacity-pipeline{stages: [
{kicker: 'Collect', name: 'The Guardian', text: "A Go daemon and scheduler. It ran our fork of Cloud Custodian across every region of a customer's accounts and pulled cost data on timers of its own. It started on an EC2 instance and later ran as one-shot ECS tasks.", parts: ['Go', 'Cloud Custodian', 'ECS']},
{kicker: 'Land', name: 'A bucket per customer', text: "Every result landed in S3 as JSON, keyed by provider, account, region and service. The Guardian hashed each file and only uploaded the ones that had changed.", parts: ['S3']},
{kicker: 'Process', name: 'Event Lambdas', text: "Queues fanned the work out to Lambdas that detected resources, ran the Violation Engine over them and loaded cost data through Athena into PostgreSQL.", parts: ['SQS', 'Lambda', 'Athena', 'PostgreSQL']},
{kicker: 'Serve', name: 'The API', text: "A fleet of Go Lambdas behind API Gateway. Cognito signed people in, a role check guarded each call, and one query model shaped every request.", parts: ['API Gateway', 'Cognito', 'DynamoDB']},
{kicker: 'Show', name: 'Two web apps', text: "CTRL and Tenacity AI, both Vue, built to static files and served from S3.", parts: ['Vue', 'TypeScript']}
]}::

My part of it was the Guardian, the Violation Engine, the query model and its cache, authentication and roles, sign-up, billing through Stripe, and the DynamoDB layer under most of those. I also started the CTRL front end and built its first version before Jan took it over.

## A rule language of its own

The security checks had to be something anyone on the team could write and change, not only the people who knew Go. So they lived in a spreadsheet, one row per rule, in a small language I wrote for the job. A rule names a field on a resource, says what type it expects to find there, and says what makes it a violation.

The engine behind it is a recursive interpreter. It splits a rule into tokens, walks into maps and arrays as the rule asks, and answers one question per resource. Patrick Schaldenbrand added `AND` and `OR` a month in. By the end the table held 419 rules, each mapped onto the controls of every framework it served.

What follows is a port of that interpreter, running in your browser on rules from the table. The resources are made up. Change either side.

::tenacity-rule::

In production a scan was one Lambda run. It took the accounts a few at a time, read each one's resources from S3, and wrote the results to PostgreSQL in batches.

## One query in, one query out

Every list in both products, assets, findings and costs alike, went through the same query object. The client sends its filters, sorting, search, timeframe, grouping and paging. The back end checks all of it against what the endpoint allows, fills in what it resolved, and sends the same object back with the data. The front end needed no bindings of its own to know what an endpoint could filter on.

The same object is also the cache key. Its MD5, with the fields that change in flight normalised out, names an entry in DynamoDB that points at the payload in S3. An entry carries its own lifetime and is dropped on the first read after it runs out.

A query reads from a command line the same way it reads from a request body, so anything the API could be asked, a terminal could ask too.

## Tenacity AI

Near the end of 2022 we made a hard pivot. CTRL was shelved, and the cost half of it became a product of its own: Tenacity AI, a FinOps application for cost centres, savings, commitments, anomalies and what each asset costs. It reused CTRL's data pipeline, so most of its code lives in CTRL's tree to this day.

Its headline number was the effective savings rate, one percentage for the return on every savings plan and reserved instance in an environment.

::tenacity-tour{product: ai}::

## The people

These are the people I built it with.

::tenacity-team{people: [
{name: 'Jason Yaeger', text: 'CEO, and the FinOps knowledge the savings queries came from.', linkedin: 'https://www.linkedin.com/in/jasonyaeger'},
{name: 'Nick Lumsden', text: "CTO, and the one who ran the company's operations.", linkedin: 'https://www.linkedin.com/in/nicklumsden'},
{name: 'Aaron Lake', text: 'Infrastructure, operations and security. Most of the Terraform.', linkedin: 'https://www.linkedin.com/in/aaron-lake'},
{name: 'Steve LaChance', text: 'CMO. Led our sales and advertising, and built the online funnel.', linkedin: 'https://www.linkedin.com/in/stevenlachance'},
{name: 'Jan Dolanský', text: 'Front end, both apps. Most of the interface code is his.', linkedin: 'https://www.linkedin.com/in/jan-dolansky', site: 'https://dolansky.dev/'},
{name: 'Patrick Schaldenbrand', text: 'The data pipeline: Athena, the SQL under it, and a large share of the Lambdas and Terraform.', linkedin: 'https://www.linkedin.com/in/patrick-schaldenbrand'},
{name: 'Jokum Hermenau', text: 'The Cloud Custodian fork, the Jira integration and a lot of SQL.', linkedin: 'https://www.linkedin.com/in/jokum-hermenau'},
{name: 'Ian Naughton', text: 'ETL, exports and the Azure cost pipeline.', linkedin: 'https://www.linkedin.com/in/ian-naughton-b1749682'},
{name: 'Rilee Smith', text: 'Communications and social media, under Steve.', linkedin: 'https://www.linkedin.com/in/rileejsmith'},
{name: 'Irene Bratsis', text: 'Product Manager, working alongside me as the product matured after the seed round.', linkedin: 'https://www.linkedin.com/in/irenebratsis'},
{name: 'Licheng Zhu', text: 'UI and UX of the product, brought in after the seed round.', linkedin: 'https://www.linkedin.com/in/lichengzhu'}
]}::
