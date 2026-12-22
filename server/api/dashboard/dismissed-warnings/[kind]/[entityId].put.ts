import { dismissedWarningRepository } from '../../../../repositories/dismissedWarningRepository'
import { requireJwtAuth } from '../../../../utils/requireAdmin'
import { dismissedWarningParamsSchema } from '../../../../validators/dashboardSchemas'

/** Hide one dashboard warning for the signed-in user only. */
export default defineEventHandler(async (event) => {
  const { userId } = requireJwtAuth(event)
  const parsed = dismissedWarningParamsSchema.safeParse(event.context.params)
  if (!parsed.success) throw createError({ statusCode: 400, message: 'Unknown warning' })
  const { kind, entityId } = parsed.data

  if (!await dismissedWarningRepository.targetExists(kind, entityId)) {
    throw createError({ statusCode: 404, message: 'Warning target not found' })
  }
  await dismissedWarningRepository.dismiss(userId, kind, entityId)

  setResponseStatus(event, 204)
  return null
})
