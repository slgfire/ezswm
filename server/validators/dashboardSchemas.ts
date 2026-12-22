import { z } from 'zod'
import { DISMISSIBLE_WARNING_KINDS } from '../../types/dashboard'

export const dismissedWarningParamsSchema = z.object({
  kind: z.enum(DISMISSIBLE_WARNING_KINDS),
  entityId: z.string().uuid()
})
