import { dismissedWarningRepository } from '../../../../repositories/dismissedWarningRepository'
import { requireJwtAuth } from '../../../../utils/requireAdmin'
import { dismissedWarningParamsSchema } from '../../../../validators/dashboardSchemas'

/** Show a hidden dashboard warning again for the signed-in user. */
export default defineEventHandler(async (event) => {
  const { userId } = requireJwtAuth(event)
  const parsed = dismissedWarningParamsSchema.safeParse(event.context.params)
  if (!parsed.success) throw createError({ statusCode: 400, message: 'Unknown warning' })
  const { kind, entityId } = parsed.data

  await dismissedWarningRepository.restore(userId, kind, entityId)

  setResponseStatus(event, 204)
  return null
})
