# 水文观测记录台

记录河流水文测站的水位、流量、泥沙和水质观测数据。

界面使用 Vue 3 + Vite + TypeScript。业务数据由
`frontend/src/data/` 下的本地数据层提供：首次打开用示例数据播种，之后的登记、筛选与状态流转
结果都持久化在浏览器 `localStorage` 里，刷新或重开浏览器都还在。dev server 已关掉自动打开页面，
启动后按终端打印的地址手工打开。

## 目录结构

```text
.
├── frontend/                 Vue 3 + Vite + TypeScript 前端（唯一运行单元）
│   ├── src/views/WorkbenchView.vue|tsx  全部模块共享工作台
│   ├── src/domain/           每个模块独立数据计算与状态逻辑
│   ├── src/api/local-service.ts   本地数据服务：列表、筛选、动作流转、导出
│   ├── src/data/             模块元数据 / 示例数据 / localStorage 持久化
│   └── vite.config.ts        dev server 配置（open: false，无 /api 代理）
├── .gitignore
└── docker-compose.yml
```

## 启动

```bash
cd frontend
npm ci
npm run dev
```

前端默认监听 `http://127.0.0.1:5173/`，dev server 不会自动打开浏览器，需要自己访问。

生产构建：

```bash
cd frontend
npm run build
```

## 业务模块

| 模块 | 目录 | 业务对象 | 主要字段 |
| --- | --- | --- | --- |
| 水位测站 | `gauge_station` | 水位测站 | 站号编号、河流名称、断面位置 |
| 水位记录 | `water_level` | 水位记录 | 记录时刻、水位读数、水尺编号 |
| 流量测验 | `discharge` | 流量测验 | 测验编号、测验方法、断面流量 |
| 泥沙监测 | `sediment` | 泥沙监测 | 样品编号、含沙量、颗粒级配 |
| 雨量站点 | `rain_gauge` | 雨量站点 | 站点编号、站点名称、集雨面积 |
| 降水记录 | `precip` | 降水记录 | 记录时段、降水量、降水类型 |
| 蒸发观测 | `evap` | 蒸发观测 | 观测日期、蒸发量、观测器型号 |
| 水质参数 | `water_qual` | 水质参数 | 采样编号、溶解氧、电导率 |
| 冰情记录 | `ice_report` | 冰情记录 | 记录日期、冰厚厘米、流冰密度 |
| 断面测量 | `cross_sect` | 断面测量 | 断面编号、起点距、河底高程 |
| 流速仪 | `current_meter` | 流速仪 | 仪器编号、检定日期、旋杯型号 |
| 地下水井 | `well_log` | 地下水井 | 井号编号、井口标高、含水层位 |
| 地下水位 | `gw_level` | 地下水位 | 观测日期、埋深读数、水温 |
| 洪痕调查 | `flood_mark` | 洪痕调查 | 洪痕编号、洪痕高程、发生年份 |
| 流域概况 | `basin_info` | 流域概况 | 流域编号、汇水面积、河长 |
| 水文年报 | `hydrology_rpt` | 水文年报 | 年报编号、统计年份、编制人 |
| 遥测站点 | `telemetry` | 遥测站点 | 站点编号、通信方式、供电方式 |
| 巡测日志 | `patrol_log` | 巡测日志 | 日志日期、巡测路线、设备状况 |

## 约定

- 所有模块共享 `frontend/src/views/WorkbenchView.vue|tsx`，读写统一走
  `frontend/src/api/local-service.ts`。
- 字段、状态、动作与流转目标集中在 `frontend/src/data/modules.ts`；示例数据在
  `frontend/src/data/seed.ts`。
- 状态流转由 `local-service.ts` 统一落盘，模块级字段校验和动作规则在
  `frontend/src/domain/<模块>.ts`，共享页面不写业务判断。
- 想回到初始数据：清掉浏览器里 `hydrology-desk:entries` 这一项，或调用 `resetModule(模块)`。

## 测次整编

从侧栏打开测次整编，按专题选择青溪初测、复测或白沙初测。资料为演示测次，不能用于真实水文决策。各专题的参考资料、读数表与附卷位于 frontend/public/survey。签发班可在说明中补充现场信息，签发后将观测单交给复核班，也可下载 JSON 交给另一台设备。复核班可从专题成果页面取用本机观测单或导入格式 1 的文件，核对读数后核发成果。已发成果保存在当前浏览器，可取回当时所用的观测单。班名是本地工作标识，不代表登录凭据。
