export type ActivityAction = 'create' | 'update' | 'delete' | 'duplicate' | 'update_port' | 'bulk_update_ports' | 'add_configured_vlans' | 'remove_configured_vlans'

export interface ActivityEntry {
  id: string
  user_id: string
  /** Site the change belongs to; null for global objects and unresolvable older entries. */
  site_id?: string | null
  action: ActivityAction
  entity_type: string
  entity_id: string
  entity_name: string
  changes?: Record<string, unknown>
  previous_state?: Record<string, unknown>
  metadata?: Record<string, unknown>
  timestamp: string
}
