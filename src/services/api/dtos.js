// DTO type definitions (JSDoc) used by the thin API client layer.

/** @typedef {"male"|"female"|"anon"} Gender */
/** @typedef {"coffee"|"walk"|"travel"|"away"} Status */

/**
 * @typedef {Object} LatLng
 * @property {number} lat
 * @property {number} lng
 */

/**
 * @typedef {Object} UserProfile
 * @property {string} id
 * @property {string} name
 * @property {string} age
 * @property {string=} photo
 * @property {Gender} gender
 * @property {string[]} interests
 */

/**
 * @typedef {Object} Spot
 * @property {string} id
 * @property {string} userId
 * @property {Status} status
 * @property {string=} message
 * @property {LatLng} position
 * @property {number} createdAt // epoch ms
 */

/**
 * @typedef {Object} Message
 * @property {string} id
 * @property {"me"|"them"|"system"} from
 * @property {string} text
 * @property {number} ts
 * @property {boolean=} isRequest
 */

/**
 * @typedef {Object} Conversation
 * @property {string} id
 * @property {string} name
 * @property {string} senderId
 * @property {string} receiverId
 * @property {number} createdAt
 * @property {Status=} senderStatus
 * @property {Status=} receiverStatus
 * @property {number} unread
 * @property {boolean} isNew
 * @property {Message[]} messages
 */

export {}; // Make this a module for tooling
