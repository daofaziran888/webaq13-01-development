import * as gauge_station from './gauge_station'
import * as water_level from './water_level'
import * as discharge from './discharge'
import * as sediment from './sediment'
import * as rain_gauge from './rain_gauge'
import * as precip from './precip'
import * as evap from './evap'
import * as water_qual from './water_qual'
import * as ice_report from './ice_report'
import * as cross_sect from './cross_sect'
import * as current_meter from './current_meter'
import * as well_log from './well_log'
import * as gw_level from './gw_level'
import * as flood_mark from './flood_mark'
import * as basin_info from './basin_info'
import * as hydrology_rpt from './hydrology_rpt'
import * as telemetry from './telemetry'
import * as patrol_log from './patrol_log'

const DOMAINS = {
  gauge_station,
  water_level,
  discharge,
  sediment,
  rain_gauge,
  precip,
  evap,
  water_qual,
  ice_report,
  cross_sect,
  current_meter,
  well_log,
  gw_level,
  flood_mark,
  basin_info,
  hydrology_rpt,
  telemetry,
  patrol_log,
}

export function domainFor(key: string) {
  const domain = DOMAINS[key as keyof typeof DOMAINS]
  if (!domain) throw new Error(`没有登记名为 ${key} 的本地领域模块`)
  return domain
}
