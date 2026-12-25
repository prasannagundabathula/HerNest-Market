function toId(val) {
  if (!val) return null;
  if (typeof val === 'string') return val;
  if (val._id) return val._id.toString();
  if (val.toString) return val.toString();
  return String(val);
}

function formatUser(userDoc, sellerProfileDoc = null, applicationDoc = null) {
  if (!userDoc) return null;
  const u = typeof userDoc.toJSON === 'function' ? userDoc.toJSON() : { ...userDoc };
  delete u.passwordHash;
  if (u._id) {
    u.id = u._id.toString();
    delete u._id;
  }
  if (sellerProfileDoc) {
    const sp = typeof sellerProfileDoc.toJSON === 'function' ? sellerProfileDoc.toJSON() : { ...sellerProfileDoc };
    if (applicationDoc) {
      sp.application = typeof applicationDoc.toJSON === 'function' ? applicationDoc.toJSON() : applicationDoc;
    }
    u.sellerProfile = sp;
  }
  return u;
}

function formatProduct(doc) {
  if (!doc) return null;
  const p = typeof doc.toJSON === 'function' ? doc.toJSON() : { ...doc };
  const category =
    p.categoryId && typeof p.categoryId === 'object' && p.categoryId.name
      ? {
          id: toId(p.categoryId),
          name: p.categoryId.name,
          slug: p.categoryId.slug,
        }
      : p.category || null;
  const seller =
    p.sellerId && typeof p.sellerId === 'object' && p.sellerId.businessName
      ? {
          id: toId(p.sellerId),
          userId: toId(p.sellerId.userId),
          businessName: p.sellerId.businessName,
          slug: p.sellerId.slug,
          publicArea: p.sellerId.publicArea,
          city: p.sellerId.city,
          state: p.sellerId.state,
          deliveryRadius: p.sellerId.deliveryRadius,
          profileImageUrl: p.sellerId.profileImageUrl,
          isAcceptingOrders: p.sellerId.isAcceptingOrders,
          approvalStatus: p.sellerId.approvalStatus,
          ratingAvg: p.sellerId.ratingAvg,
          ratingCount: p.sellerId.ratingCount,
        }
      : p.seller || null;

  const images = Array.isArray(p.images)
    ? [...p.images].sort((a, b) => (b.isPrimary ? 1 : 0) - (a.isPrimary ? 1 : 0) || (a.sortOrder || 0) - (b.sortOrder || 0))
    : [];

  return {
    ...p,
    id: toId(p._id || p.id),
    sellerId: toId(p.sellerId),
    categoryId: toId(p.categoryId),
    price: Number(p.price),
    category,
    seller,
    images,
  };
}

function escapeRegex(str) {
  return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = { toId, formatUser, formatProduct, escapeRegex };
