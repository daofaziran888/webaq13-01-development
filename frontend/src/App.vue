<template>
  <div class="app-shell">
    <aside class="app-side">
      <h1 class="app-title">水文观测记录台</h1>
      <nav class="nav-list">
        <RouterLink v-for="item in navItems" :key="item.path" :to="item.path" class="nav-item">
          {{ item.label }}
        </RouterLink>
      </nav>
    </aside>
    <main class="app-main">
      <header class="app-head">
        <span class="head-desc">记录河流水文测站的水位、流量、泥沙和水质观测数据。</span>
      </header>
      <RouterView :key="$route.path" />
    </main>
  </div>
</template>

<script setup lang="ts">
const navItems = [{ label: '测次整编', path: '/survey/crest' }, { label: "运营概览", path: "/" }, { label: "水位测站", path: "/gauge_station" }, { label: "水位记录", path: "/water_level" }, { label: "流量测验", path: "/discharge" }, { label: "泥沙监测", path: "/sediment" }, { label: "雨量站点", path: "/rain_gauge" }, { label: "降水记录", path: "/precip" }, { label: "蒸发观测", path: "/evap" }, { label: "水质参数", path: "/water_qual" }, { label: "冰情记录", path: "/ice_report" }, { label: "断面测量", path: "/cross_sect" }, { label: "流速仪", path: "/current_meter" }, { label: "地下水井", path: "/well_log" }, { label: "地下水位", path: "/gw_level" }, { label: "洪痕调查", path: "/flood_mark" }, { label: "流域概况", path: "/basin_info" }, { label: "水文年报", path: "/hydrology_rpt" }, { label: "遥测站点", path: "/telemetry" }, { label: "巡测日志", path: "/patrol_log" }]
</script>
