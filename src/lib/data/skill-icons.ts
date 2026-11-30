import type { Component } from 'svelte'
import {
  SiApache,
  SiApachecordova,
  SiApachekafka,
  SiApacheparquet,
  SiAsana,
  SiBlender,
  SiBootstrap,
  SiClickhouse,
  SiCplusplus,
  SiCss,
  SiDart,
  SiDatadog,
  SiDeno,
  SiDigitalocean,
  SiDocker,
  SiElasticsearch,
  SiElectron,
  SiExpo,
  SiFigma,
  SiFlask,
  SiFlutter,
  SiFlydotio,
  SiGithubactions,
  SiGnubash,
  SiGo,
  SiGodotengine,
  SiGooglecloud,
  SiGrafana,
  SiGraphql,
  SiHuggingface,
  SiInsomnia,
  SiJavascript,
  SiJenkins,
  SiJira,
  SiKubernetes,
  SiLua,
  SiMongodb,
  SiNextdotjs,
  SiNginx,
  SiNodedotjs,
  SiOpenapiinitiative,
  SiP5dotjs,
  SiPhp,
  SiPostgresql,
  SiPostman,
  SiPython,
  SiPytorch,
  SiReact,
  SiRedis,
  SiRuby,
  SiRust,
  SiSharp,
  SiSupabase,
  SiTailwindcss,
  SiTensorflow,
  SiThreedotjs,
  SiTrello,
  SiTypescript,
  SiUnity,
  SiUnrealengine,
  SiVercel,
  SiVite,
  SiVuedotjs,
} from '@icons-pack/svelte-simple-icons'
import {
  Code,
  Database,
  GitBranch,
  MessageSquare,
  Monitor,
  Palette,
  Server,
  Settings,
} from '@lucide/svelte'

/** Keyed by `Skill.icon`. A key with no brand mark gets a generic glyph. */
export const SKILL_ICONS: Record<string, Component<any>> = {
  // Programming Languages
  go: SiGo,
  python: SiPython,
  typescript: SiTypescript,
  javascript: SiJavascript,
  csharp: SiSharp,
  java: Code,
  lua: SiLua,
  php: SiPhp,
  bash: SiGnubash,
  cplusplus: SiCplusplus,
  rust: SiRust,
  dart: SiDart,
  ruby: SiRuby,
  deno: SiDeno,

  // Web Technologies
  vue: SiVuedotjs,
  react: SiReact,
  nextjs: SiNextdotjs,
  vite: SiVite,
  nodejs: SiNodedotjs,
  electron: SiElectron,
  threejs: SiThreedotjs,
  p5js: SiP5dotjs,
  flask: SiFlask,

  // Styling
  css: SiCss,
  tailwind: SiTailwindcss,
  bootstrap: SiBootstrap,

  // Databases
  postgresql: SiPostgresql,
  supabase: SiSupabase,
  mongodb: SiMongodb,
  graphql: SiGraphql,
  clickhouse: SiClickhouse,
  elasticsearch: SiElasticsearch,
  redis: SiRedis,
  parquet: SiApacheparquet,

  // DevOps & CI/CD
  docker: SiDocker,
  kubernetes: SiKubernetes,
  nginx: SiNginx,
  apache: SiApache,
  githubactions: SiGithubactions,
  concourse: GitBranch,
  jenkins: SiJenkins,

  // Hypervisors & Cloud Platforms
  aws: Server, // No AWS icon in simple-icons v7
  azure: Server,
  gcp: SiGooglecloud,
  digitalocean: SiDigitalocean,
  flyio: SiFlydotio,
  vercel: SiVercel,

  // Tools & APIs
  postman: SiPostman,
  insomnia: SiInsomnia,
  openapi: SiOpenapiinitiative,
  websockets: MessageSquare,
  kafka: SiApachekafka,
  sqs: Server,

  // Project Management
  trello: SiTrello,
  jira: SiJira,
  asana: SiAsana,
  youtrack: Settings,

  // Monitoring
  datadog: SiDatadog,
  grafana: SiGrafana,
  cloudwatch: Monitor,

  // ML/AI & Creative
  pytorch: SiPytorch,
  tensorflow: SiTensorflow,
  diffusers: SiHuggingface,
  transformers: SiHuggingface,
  blender: SiBlender,
  unity: SiUnity,
  unreal: SiUnrealengine,
  godot: SiGodotengine,
  love2d: Code,
  adobe: Palette,
  figma: SiFigma,

  // Mobile
  flutter: SiFlutter,
  cordova: SiApachecordova,
  expo: SiExpo,

  default: Code,
  database: Database,
}

export function skillIcon(key: string | undefined): Component<any> {
  return SKILL_ICONS[key ?? 'default'] ?? SKILL_ICONS.default
}
