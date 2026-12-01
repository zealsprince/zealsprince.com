// Every screen comes out of my own Draw.io board of the two products.
// Account numbers, resource ids, addresses and my teammates' photos are
// covered. The file names under /img/tenacity carry two widths each.

export const IMG = '/img/tenacity'

export interface Shot {
  /** File stem under IMG, served as `<stem>-720.webp` and `<stem>-1800.webp` */
  image: string
  title: string
  text: string
  /** Width over height, so the frame holds its place before the image loads */
  ratio: number
}

export interface Group {
  name: string
  shots: Shot[]
}

export interface Tour {
  name: string
  /** The product's own mark */
  mark: 'ctrl' | 'ai'
  groups: Group[]
}

export const TOURS: Record<string, Tour> = {
  ctrl: {
    name: 'Tenacity CTRL',
    mark: 'ctrl',
    groups: [
      {
        name: 'Home',
        shots: [
          { image: 'ctrl-home-dark', ratio: 1.658, title: 'Home', text: 'Assets, spend, compliance and violations on one page.' },
          { image: 'ctrl-home-light', ratio: 1.877, title: 'Home, light theme', text: 'The same page in the light theme, with the security metrics under it.' },
        ],
      },
      {
        name: 'Onboarding',
        shots: [
          { image: 'ctrl-signup', ratio: 1.952, title: 'Sign-up', text: 'Self-service sign-up, with a Google account or an email address.' },
          { image: 'ctrl-connect', ratio: 1.658, title: 'Connect an account', text: 'The root or payer account goes in first, then any sub accounts. The numbers here are placeholders.' },
          { image: 'ctrl-final-steps', ratio: 1.658, title: 'Final steps', text: 'One CloudFormation template per account finishes the integration. The dashboard is open while the first scan runs.' },
        ],
      },
      {
        name: 'Assets',
        shots: [
          { image: 'ctrl-assets-dark', ratio: 1.658, title: 'Asset management', text: 'Every resource in the environment, counted per service and grouped by what it does.' },
          { image: 'ctrl-assets-light', ratio: 1.6, title: 'A larger environment', text: 'The same inventory on an environment of close to twenty thousand assets.' },
          { image: 'ctrl-insights-world', ratio: 1.658, title: 'Global Insights', text: 'Every region with something running in it, on one map.' },
          { image: 'ctrl-insights-region', ratio: 1.658, title: 'A region', text: 'A region opens into its services, with asset and vulnerability counts beside each.' },
          { image: 'ctrl-insights-light', ratio: 1.888, title: 'Global Insights, light theme', text: 'The region list and the map in the light theme.' },
        ],
      },
      {
        name: 'Compliance',
        shots: [
          { image: 'ctrl-compliance-summary', ratio: 1.658, title: 'Compliance summary', text: 'One score, then pass and fail counts per framework for AWS and Azure.' },
          { image: 'ctrl-compliance-heatmap', ratio: 1.658, title: 'Control heatmap', text: 'NIST SP 800-53 as a heatmap of its control families. A control opens into the checks behind it.' },
          { image: 'ctrl-compliance-findings', ratio: 1.658, title: 'Findings', text: 'A check lists the resources it ran against, by account and region, with the ones that failed.' },
          { image: 'ctrl-compliance-frameworks', ratio: 1.658, title: 'Frameworks', text: 'Frameworks switch on and off per company. A disabled one stays readable and drops out of the score.' },
        ],
      },
      {
        name: 'Security',
        shots: [
          { image: 'ctrl-security', ratio: 1.641, title: 'Security dashboard', text: 'A security score with its trend, the most impactful vulnerabilities and counts by kind.' },
          { image: 'ctrl-security-jira', ratio: 1.83, title: 'Jira tickets', text: 'Selected findings become a Jira ticket with a subtask per resource, without leaving CTRL.' },
          { image: 'ctrl-security-suppress', ratio: 1.83, title: 'Suppressions', text: 'A finding that is an accepted risk can be suppressed.' },
        ],
      },
      {
        name: 'Billing',
        shots: [
          { image: 'ctrl-billing', ratio: 1.891, title: 'Billing dashboard', text: 'The spend trend, the forecast and the savings on offer, then cost by service, account and region.' },
        ],
      },
      {
        name: 'Settings',
        shots: [
          { image: 'ctrl-team', ratio: 1.658, title: 'Team', text: 'The people in a company and the roles they hold. This is ours.' },
          { image: 'ctrl-member', ratio: 1.658, title: 'A team member', text: 'Roles stack, and each one says what it grants.' },
          { image: 'ctrl-roles', ratio: 1.658, title: 'Roles and permissions', text: 'A role is a set of read and write permissions, one pair per area of the product.' },
          { image: 'ctrl-customization', ratio: 1.658, title: 'Customization', text: 'A company picks its own colours and mark. These are Tenacity\'s.' },
          { image: 'ctrl-company-billing', ratio: 1.658, title: 'Company billing', text: 'Subscriptions ran through Stripe.' },
        ],
      },
      {
        name: 'Devtools',
        shots: [
          { image: 'ctrl-devtools-api', ratio: 1.658, title: 'Devtools', text: 'A panel inside the app for the team. The API tab lists the store modules behind the page, with cache controls.' },
          { image: 'ctrl-devtools-request', ratio: 1.658, title: 'A request by hand', text: 'Any endpoint can be called from the panel, as any company, and the call reports its time and size.' },
          { image: 'ctrl-devtools-guardian', ratio: 1.658, title: 'Guardian health', text: 'The Guardian\'s last writes and each of its tasks by day, failed or succeeded.' },
          { image: 'ctrl-devtools-company', ratio: 1.658, title: 'Company flags', text: 'Which providers and features a company has switched on.' },
        ],
      },
      {
        name: 'Changelog',
        shots: [
          { image: 'ctrl-changelog', ratio: 1.658, title: 'Changelog', text: 'Every update to CTRL, written up inside the app.' },
          { image: 'ctrl-changelog-entry', ratio: 1.658, title: 'An entry', text: 'March 2022, the new homepage and company customization.' },
        ],
      },
    ],
  },

  ai: {
    name: 'Tenacity AI',
    mark: 'ai',
    groups: [
      {
        name: 'Savings',
        shots: [
          { image: 'ai-savings', ratio: 1.171, title: 'Savings', text: 'The effective savings rate against its full potential, commitment coverage and the opportunities still open.' },
          { image: 'ai-reporting-savings', ratio: 1.772, title: 'Lifetime savings', text: 'What Tenacity saved an environment since sign-up, month by month.' },
        ],
      },
      {
        name: 'Commitments',
        shots: [
          { image: 'ai-commitments', ratio: 1.932, title: 'Commitments', text: 'Spend split across savings plans, reserved instances and on-demand, with utilization and what is left to optimize.' },
          { image: 'ai-commitments-expiry', ratio: 1.175, title: 'Expiring commitments', text: 'When savings plans and reserved instances run out, and what expires in the next 30 days.' },
        ],
      },
      {
        name: 'Allocations',
        shots: [
          { image: 'ai-allocations-budget', ratio: 1.932, title: 'A view', text: 'A view is a slice of spend with its own budget and forecast. This one is production.' },
          { image: 'ai-allocations-manage', ratio: 1.772, title: 'Views', text: 'Views side by side. A view\'s filter is a tag expression.' },
          { image: 'ai-allocations-group', ratio: 1.766, title: 'Group by', text: 'Spend grouped by product, account or region, down to one resource and its tags.' },
          { image: 'ai-allocations-create', ratio: 1.758, title: 'Creating a view', text: 'A view picks its forecasting method and a monthly or yearly budget.' },
        ],
      },
      {
        name: 'Alerting',
        shots: [
          { image: 'ai-alerting-dark', ratio: 1.798, title: 'Alerting', text: 'Anomalies beside the forecasted variance, and a log of the alerts that fired.' },
          { image: 'ai-alerting-create', ratio: 1.932, title: 'An alert rule', text: 'Three kinds of rule: anomaly, forecast and threshold. An alert goes to Slack, Teams or email.' },
          { image: 'ai-alerting-anomalies', ratio: 1.932, title: 'Anomalies', text: 'Each anomaly with its events, score and confidence.' },
          { image: 'ai-alerting-summary', ratio: 1.932, title: 'Alerting, light theme', text: 'The summary in the light theme.' },
        ],
      },
      {
        name: 'Reporting',
        shots: [
          { image: 'ai-reporting-costs', ratio: 1.928, title: 'Costs', text: 'Month to date against last month and the forecast, then the top services and accounts.' },
          { image: 'ai-reporting-products', ratio: 1.772, title: 'By product', text: 'The highest costing products month by month, each with its own trend.' },
          { image: 'ai-reporting-forecast', ratio: 1.176, title: 'Forecast', text: 'Tenacity\'s forecast beside the provider\'s, per account, with a choice of method.' },
          { image: 'ai-reporting-chargeback', ratio: 1.767, title: 'Chargeback', text: 'Spend per account and product with a custom charge on top, ready to export.' },
          { image: 'ai-reporting-regions', ratio: 1.778, title: 'Regions', text: 'Spend by region, on the map and as a list.' },
        ],
      },
      {
        name: 'App',
        shots: [
          { image: 'ai-search', ratio: 1.772, title: 'Search', text: 'One box for searching the environment and for commands, like switching provider or theme.' },
          { image: 'ai-settings', ratio: 1.772, title: 'Settings', text: 'Light, dark, or whatever the system says.' },
        ],
      },
    ],
  },
}
