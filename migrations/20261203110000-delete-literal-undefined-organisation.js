import { orgCollection } from '../src/repositories/organisation.js'
import { createLogger } from '../src/common/helpers/logging/logger.js'

/**
 * Deletes organisations with an ID that's literally the string "undefined".
 *
 * @param {Db} db - The Mongo database
 * @param {Object} logger - The logger
 *
 * @returns {Promise<void>}
 */
export const deleteOrganisationsWithUndefinedStringId = async (db, logger) => {
  const collection = db.collection(orgCollection)

  const orgs = await collection.find({ organisationId: 'undefined' }).toArray()
  logger.info(`migration delete-literal-undefined-organisation: checking for organisations with 'undefined' organisationId: ${orgs.length} found`)
  /*
   * There can't be more than one becauseof the unique constraint on org id, so if
   * there is, abort, something's wrong.
   */
  if (orgs.length > 1) {
    throw new Error(`migration delete-literal-undefined-organisation: expected at most 1 organisation with 'undefined' organisationId, found ${orgs.length}`)
  }

  if (orgs.length === 1) {
    // Log the org to be deleted so there's a full record
    logger.info(`migration delete-literal-undefined-organisation: deleting organisation with 'undefined' organisationId: ${JSON.stringify(orgs[0])}`)
    const { deletedCount } = await collection.deleteOne({ _id: orgs[0]._id })
    logger.info(`migration delete-literal-undefined-organisation: deleted ${deletedCount} organisation`)
  }
}

/*
 * Delete organisations with literal string 'undefined; organisationId, left over from
 * bad data. Idempotent.
 */
export const up = async (db) => {
  await deleteOrganisationsWithUndefinedStringId(db, createLogger())
}
