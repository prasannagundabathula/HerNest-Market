const { Schema } = require('mongoose');

function applyBaseJSON(schema, { stripFields = [] } = {}) {
  schema.set('toJSON', {
    virtuals: true,
    versionKey: false,
    transform(_doc, ret) {
      if (ret._id !== undefined) {
        ret.id = ret._id.toString();
        delete ret._id;
      }
      for (const field of stripFields) {
        delete ret[field];
      }
      return ret;
    },
  });

  schema.set('toObject', {
    virtuals: true,
    versionKey: false,
    transform(_doc, ret) {
      if (ret._id !== undefined) {
        ret.id = ret._id.toString();
        delete ret._id;
      }
      for (const field of stripFields) {
        delete ret[field];
      }
      return ret;
    },
  });
}

function isValidObjectId(id) {
  return typeof id === 'string' && /^[0-9a-fA-F]{24}$/.test(id);
}

module.exports = { applyBaseJSON, isValidObjectId, Schema };
