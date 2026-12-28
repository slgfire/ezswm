export interface Network {
  id: string
  site_id: string
  slug: string
  name: string
  vlan_id?: string
  subnet: string
  /** Read-only, set by the server. Present only on IPv6 networks. */
  address_family?: 6
  gateway?: string
  dns_servers: string[]
  description?: string
  is_favorite: boolean
  exclude_from_utilization: boolean
  created_at: string
  updated_at: string
}
