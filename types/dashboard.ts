import type { ActivityEntry } from './activity'

/** Warnings a user may hide. Duplicate IPs are real errors and always stay visible. */
export const DISMISSIBLE_WARNING_KINDS = ['high_usage', 'orphan_vlan'] as const
export type DismissibleWarningKind = typeof DISMISSIBLE_WARNING_KINDS[number]

export interface DismissedWarning {
  kind: DismissibleWarningKind
  /** Network id for high_usage, VLAN id for orphan_vlan. */
  entity_id: string
}

export interface DashboardSwitchPorts {
  id: string
  name: string
  role: string | null
  is_favorite: boolean
  up: number
  down: number
  disabled: number
  total: number
}

export interface DashboardNetworkUtilization {
  id: string
  slug: string
  name: string
  subnet: string
  is_favorite: boolean
  total_hosts: number
  allocated: number
  ranges: number
  percentage: number
  dhcp_percent: number
  reserved_percent: number
  vlan_color: string | null
  vlan_name: string | null
  vlan_id: number | null
}

/** One row of the activity card: the newest of `count` consecutive equal changes to one object. */
export interface DashboardActivity extends ActivityEntry {
  count: number
}

export interface DashboardStats {
  counts: { switches: number, vlans: number, networks: number, allocations: number, addresses: number }
  portStatus: { up: number, down: number, disabled: number }
  switchPorts: DashboardSwitchPorts[]
  networkUtilization: DashboardNetworkUtilization[]
  orphanVlans: Array<{ id: string, vlan_id: number, name: string }>
  highUsageNetworks: DashboardNetworkUtilization[]
  duplicateIps: string[]
  dismissedWarnings: DismissedWarning[]
  /** Favorite subnets excluded from utilization: still listed, but without a percentage. */
  untrackedFavorites: Array<{ id: string, slug: string, name: string, subnet: string }>
  recentActivity: DashboardActivity[]
}
