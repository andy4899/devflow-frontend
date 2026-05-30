export type StepType =
  | 'requirements'
  | 'overview'
  | 'detail'
  | 'table'
  | 'backend_code'
  | 'unit_test'
  | 'test_case'
  | 'frontend_code'

export interface StepConfig {
  type: StepType
  label: string
  description: string
  needsPrev: boolean
  group: 'common' | 'backend' | 'frontend'
}

export const STEPS: StepConfig[] = [
  { type: 'requirements', label: '需求理解', description: '将口述需求整理成结构化需求文档', needsPrev: false, group: 'common' },
  { type: 'overview', label: '概要设计', description: '模块划分、架构图、技术选型确认', needsPrev: true, group: 'backend' },
  { type: 'detail', label: '详细设计', description: '接口清单、请求/响应、时序图', needsPrev: true, group: 'backend' },
  { type: 'table', label: '表设计', description: '数据库表结构、DDL、ER 图', needsPrev: true, group: 'backend' },
  { type: 'backend_code', label: '后端代码', description: '生成完整可运行的后端代码', needsPrev: true, group: 'backend' },
  { type: 'unit_test', label: '单元测试', description: '基于代码生成 JUnit5 + Mockito 测试', needsPrev: true, group: 'backend' },
  { type: 'test_case', label: '测试用例', description: '生成 Postman Collection v2.1 JSON', needsPrev: true, group: 'backend' },
  { type: 'frontend_code', label: '前端代码', description: '根据接口定义生成完整前端代码', needsPrev: true, group: 'frontend' },
]

export interface TechStack {
  backendLang: string
  backendFramework: string
  jdkVersion: string
  springbootVersion: string
  buildTool: string
  database: string
  orm: string
  frontendLang: string
  frontendFramework: string
  extraRequirements: string
}

export interface StepState {
  input: string
  output: string
  status: 'idle' | 'loading' | 'done' | 'error'
  modifyInput: string
  /** 仅表设计步骤使用 */
  tableMode: 'new' | 'existing'
  existingTableDdl: string
}

export interface WorkflowConfig {
  includeBackend: boolean
  includeFrontend: boolean
  includeOverview: boolean
  includeDetail: boolean
}

export const DEFAULT_WORKFLOW: WorkflowConfig = {
  includeBackend: true,
  includeFrontend: false,
  includeOverview: true,
  includeDetail: true,
}

export function getVisibleSteps(config: WorkflowConfig): StepConfig[] {
  return STEPS.filter((step) => {
    if (step.group === 'common') return true
    if (step.group === 'backend') {
      if (!config.includeBackend) return false
      if (step.type === 'overview') return config.includeOverview
      if (step.type === 'detail') return config.includeDetail
      return true
    }
    if (step.group === 'frontend') return config.includeFrontend
    return true
  })
}

export interface GenerateRequest {
  stepType: StepType
  userInput?: string
  prevOutput?: string
  existingTable?: string
  projectName?: string
  backendLang?: string
  backendFramework?: string
  jdkVersion?: string
  springbootVersion?: string
  buildTool?: string
  database?: string
  orm?: string
  frontendLang?: string
  frontendFramework?: string
  extraRequirements?: string
}
