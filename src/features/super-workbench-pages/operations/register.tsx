/**
 * operations 九视图注册：由外壳 page-registry 的 import.meta.glob 自动发现。
 * 页面依次为：平面指挥 / 3D 空间 / 团队沟通 / 我的团队 / 岗位预设 /
 * 编辑架构 / 我的项目 / 我的任务 / 待我审核。
 */
import { defineSuperPages } from '../../super-workbench/page-contract.ts'
import { ArchitecturePage } from './ArchitecturePage.tsx'
import { ControlPage } from './ControlPage.tsx'
import { GroupPage } from './GroupPage.tsx'
import { ProjectsPage, RolesPage, TasksPage, TeamPage } from './LibraryPages.tsx'
import { ReviewPage } from './ReviewPage.tsx'
import { SpacePage } from './SpacePage.tsx'
import './operations.css'

export default defineSuperPages(
  { pageId: 'control', component: ControlPage },
  { pageId: 'space', component: SpacePage },
  { pageId: 'group', component: GroupPage },
  { pageId: 'team', component: TeamPage },
  { pageId: 'roles', component: RolesPage },
  { pageId: 'architecture', component: ArchitecturePage },
  { pageId: 'projects', component: ProjectsPage },
  { pageId: 'tasks', component: TasksPage },
  { pageId: 'review', component: ReviewPage },
)
