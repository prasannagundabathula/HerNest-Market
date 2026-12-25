const bcrypt = require('bcryptjs');
const { connectDB, disconnectDB } = require('./config/db');
const {
  User,
  SellerProfile,
  SellerApplication,
  Category,
  Product,
  Cart,
  WishlistItem,
  Address,
  Order,
  Payment,
  Review,
  Notification,
  CustomRequest,
} = require('./models');

async function seedDatabase({ closeConnection = true } = {}) {
  await connectDB();
  console.log('Seeding HerNest Market MongoDB database...');

  const adminPass = await bcrypt.hash(process.env.SEED_ADMIN_PASSWORD || 'Admin@12345', 12);
  const sellerPass = await bcrypt.hash(process.env.SEED_SELLER_PASSWORD || 'Seller@12345', 12);
  const custPass = await bcrypt.hash(process.env.SEED_CUSTOMER_PASSWORD || 'Customer@12345', 12);

  // 1. Admin
  const admin = await User.findOneAndUpdate(
    { email: 'admin@hernestmarket.in' },
    {
      $setOnInsert: {
        fullName: 'Meera Krishnan',
        email: 'admin@hernestmarket.in',
        phone: '+919848000001',
        passwordHash: adminPass,
        role: 'ADMIN',
        isActive: true,
      },
    },
    { returnDocument: 'after', upsert: true }
  );

  // 2. Customers
  const kavya = await User.findOneAndUpdate(
    { email: 'kavya.reddy@example.in' },
    {
      $setOnInsert: {
        fullName: 'Kavya Reddy',
        email: 'kavya.reddy@example.in',
        phone: '+919848011122',
        passwordHash: custPass,
        role: 'CUSTOMER',
        customerProfile: {
          preferredCity: 'Vijayawada, Andhra Pradesh',
          preferredArea: 'Benz Circle / MG Road',
          deliveryNotes: 'Call 10 minutes before arrival.',
        },
      },
    },
    { returnDocument: 'after', upsert: true }
  );
  await Cart.findOneAndUpdate({ userId: kavya._id }, { $setOnInsert: { userId: kavya._id, items: [] } }, { upsert: true });

  const ananya = await User.findOneAndUpdate(
    { email: 'ananya.k@example.in' },
    {
      $setOnInsert: {
        fullName: 'Ananya Kulkarni',
        email: 'ananya.k@example.in',
        phone: '+919848022233',
        passwordHash: custPass,
        role: 'CUSTOMER',
        customerProfile: {
          preferredCity: 'Hyderabad, Telangana',
          preferredArea: 'Jubilee Hills',
        },
      },
    },
    { returnDocument: 'after', upsert: true }
  );
  await Cart.findOneAndUpdate({ userId: ananya._id }, { $setOnInsert: { userId: ananya._id, items: [] } }, { upsert: true });

  // 3. Categories
  const categoryDefs = [
    {
      name: 'Homemade Food',
      slug: 'homemade-food',
      description: 'Pickles, podis, sweets & traditional Andhra snacks',
      imageUrl: '/assets/images/cat-homemade-food.png',
      sortOrder: 1,
    },
    {
      name: 'Bakery & Desserts',
      slug: 'bakery-desserts',
      description: 'Eggless cakes, cupcakes & artisanal chocolates',
      imageUrl: '/assets/images/cat-bakery.png',
      sortOrder: 2,
    },
    {
      name: 'Sarees & Clothing',
      slug: 'sarees-clothing',
      description: 'Handloom weaves, cotton-silk drapes & tailoring',
      imageUrl: '/assets/images/cat-sarees.png',
      sortOrder: 3,
    },
    {
      name: 'Handmade Jewellery',
      slug: 'handmade-jewellery',
      description: 'Terracotta, kemp temple & silk-thread craft',
      imageUrl: '/assets/images/cat-jewellery.png',
      sortOrder: 4,
    },
    {
      name: 'Home Decor & Gifts',
      slug: 'home-decor-gifts',
      description: 'Diyas, brass-inlay boxes & curated gift hampers',
      imageUrl: '/assets/images/cat-home-decor.png',
      sortOrder: 5,
    },
    {
      name: 'Daily Meals',
      slug: 'daily-meals',
      description: 'Freshly cooked homestyle Andhra tiffins & thalis',
      imageUrl: '/assets/images/cat-daily-meals.png',
      sortOrder: 6,
    },
  ];

  const categories = {};
  for (const def of categoryDefs) {
    categories[def.slug] = await Category.findOneAndUpdate(
      { slug: def.slug },
      { $set: def },
      { returnDocument: 'after', upsert: true }
    );
  }

  // 4. Approved Sellers
  const sellerDefs = [
    {
      email: 'padmavathi@hernestmarket.in',
      phone: '+919848100001',
      fullName: 'Padmavathi Devi',
      businessName: 'Padmavathi Home Foods',
      slug: 'padmavathi-home-foods',
      businessCategory: 'Homemade Food',
      description:
        'Three generations of authentic Konaseema avakaya pickles, roasted spice podis, and festival sweets made in cold-pressed gingelly oil with zero preservatives.',
      addressLine: 'Door 14-2-8, Near Ramalayam Street',
      publicArea: 'Mummidivaram Town',
      city: 'Mummidivaram',
      state: 'Andhra Pradesh',
      pinCode: '533216',
      deliveryRadius: 'Within 10 km (City-Wide)',
      profileImageUrl: '/assets/images/maker-padmavathi.png',
      fssaiNumber: '20124034000182',
      latitude: 16.6477,
      longitude: 82.1112,
    },
    {
      email: 'lakshmi@hernestmarket.in',
      phone: '+919848100002',
      fullName: 'Lakshmi Narayana',
      businessName: "Lakshmi's Oven & Crumbs",
      slug: 'lakshmis-oven-crumbs',
      businessCategory: 'Bakery & Desserts',
      description:
        'Small-batch 100% eggless tea cakes, rose pistachio bakes, and celebration truffle tortes prepared fresh to order from a spotless home bakery.',
      addressLine: 'Flat 302, Sai Enclave, MG Road',
      publicArea: 'Benz Circle',
      city: 'Vijayawada',
      state: 'Andhra Pradesh',
      pinCode: '520010',
      deliveryRadius: 'Within 5 km (Local)',
      profileImageUrl: '/assets/images/maker-lakshmi.png',
      fssaiNumber: '20124066000491',
      latitude: 16.4971,
      longitude: 80.6512,
    },
    {
      email: 'bhavani.handloom@hernestmarket.in',
      phone: '+919848100003',
      fullName: 'Bhavani Devi',
      businessName: 'Bhavani Handloom Studio',
      slug: 'bhavani-handloom-studio',
      businessCategory: 'Sarees & Clothing',
      description:
        'Curated Mangalagiri cotton, Kanchipuram zari silk, and custom hand-embroidered festive dress sets finished with complimentary fall and pico stitching.',
      addressLine: 'Plot 21, Weaver Colony, Patamata',
      publicArea: 'Patamata',
      city: 'Vijayawada',
      state: 'Andhra Pradesh',
      pinCode: '520010',
      deliveryRadius: 'Pan-India Courier',
      profileImageUrl: '/assets/images/maker-bhavani.png',
      latitude: 16.4945,
      longitude: 80.6641,
    },
    {
      email: 'sailakshmi@hernestmarket.in',
      phone: '+919848100004',
      fullName: 'Sai Lakshmi',
      businessName: 'Sri Sai Craft Corner',
      slug: 'sri-sai-craft-corner',
      businessCategory: 'Handmade Jewellery',
      description:
        'Hand-wrapped silk-thread jhumkas, antique kemp bangles, and brass-inlay keepsake boxes crafted to match bridal and festive sarees.',
      addressLine: 'House 8-12, Danavaipeta',
      publicArea: 'Danavaipeta',
      city: 'Rajahmundry',
      state: 'Andhra Pradesh',
      pinCode: '533103',
      deliveryRadius: 'Pan-India Courier',
      profileImageUrl: '/assets/images/maker-sai-lakshmi.png',
      latitude: 17.0005,
      longitude: 81.804,
    },
    {
      email: 'annapurna@hernestmarket.in',
      phone: '+919848100005',
      fullName: 'Annapurna Devi',
      businessName: 'Annapurna Daily Tiffins',
      slug: 'annapurna-daily-tiffins',
      businessCategory: 'Daily Meals',
      description:
        'Wholesome freshly cooked South Indian breakfast tiffins, executive Andhra lunch boxes, and homemade ghee sweets delivered warm every day.',
      addressLine: 'Line 4, Bhanugudi Junction',
      publicArea: 'Bhanugudi',
      city: 'Kakinada',
      state: 'Andhra Pradesh',
      pinCode: '533003',
      deliveryRadius: 'Within 5 km (Local)',
      profileImageUrl: '/assets/images/maker-annapurna.png',
      fssaiNumber: '20124055000319',
      latitude: 16.9604,
      longitude: 82.2381,
    },
    {
      email: 'bhavani.bakes@hernestmarket.in',
      phone: '+919848100006',
      fullName: 'Bhavani Prasad',
      businessName: 'Bhavani Home Bakes',
      slug: 'bhavani-home-bakes',
      businessCategory: 'Bakery & Desserts',
      description:
        'Belgian dark chocolate ganache cakes, artisanal gift hampers, and festive cupcake boxes baked fresh in MVP Colony.',
      addressLine: 'Sector 6, MVP Colony',
      publicArea: 'MVP Colony',
      city: 'Visakhapatnam',
      state: 'Andhra Pradesh',
      pinCode: '530017',
      deliveryRadius: 'Within 10 km (City-Wide)',
      profileImageUrl: '/assets/images/maker-bhavani-bakes.png',
      fssaiNumber: '20124077000208',
      latitude: 17.7384,
      longitude: 83.3372,
    },
  ];

  const sellers = {};
  for (const s of sellerDefs) {
    const user = await User.findOneAndUpdate(
      { email: s.email },
      {
        $setOnInsert: {
          fullName: s.fullName,
          email: s.email,
          phone: s.phone,
          passwordHash: sellerPass,
          role: 'SELLER',
          avatarUrl: s.profileImageUrl,
        },
      },
      { returnDocument: 'after', upsert: true }
    );
    await Cart.findOneAndUpdate({ userId: user._id }, { $setOnInsert: { userId: user._id, items: [] } }, { upsert: true });

    const profile = await SellerProfile.findOneAndUpdate(
      { slug: s.slug },
      {
        $set: { profileImageUrl: s.profileImageUrl, approvalStatus: 'APPROVED' },
        $setOnInsert: {
          userId: user._id,
          businessName: s.businessName,
          slug: s.slug,
          businessCategory: s.businessCategory,
          description: s.description,
          addressLine: s.addressLine,
          publicArea: s.publicArea,
          city: s.city,
          state: s.state,
          pinCode: s.pinCode,
          deliveryRadius: s.deliveryRadius,
          fssaiNumber: s.fssaiNumber || null,
          womenOwnedConfirmed: true,
          isAcceptingOrders: true,
          ratingAvg: 4.8,
          ratingCount: 14,
          latitude: s.latitude,
          longitude: s.longitude,
        },
      },
      { returnDocument: 'after', upsert: true }
    );

    await SellerApplication.findOneAndUpdate(
      { sellerProfileId: profile._id },
      {
        $setOnInsert: {
          sellerProfileId: profile._id,
          fullName: s.fullName,
          email: s.email,
          phone: s.phone,
          businessName: s.businessName,
          category: s.businessCategory,
          description: s.description,
          addressLine: s.addressLine,
          publicArea: s.publicArea,
          city: s.city,
          state: s.state,
          pinCode: s.pinCode,
          deliveryRadius: s.deliveryRadius,
          status: 'APPROVED',
          reviewedById: admin._id,
          reviewedAt: new Date(Date.now() - 10 * 86400000),
        },
      },
      { upsert: true }
    );

    sellers[s.slug] = profile;
  }

  // 5. Pending Seller Applications
  const pendingDefs = [
    {
      email: 'satyavati@example.in',
      phone: '+919848200001',
      fullName: 'Satyavati Devi',
      businessName: 'Satyavati Traditional Sweets',
      slug: 'satyavati-traditional-sweets',
      category: 'Homemade Food',
      description: 'Pure ghee sunnundalu, besan laddus, and festive Andhra ariselu handcrafted in small hygienic batches.',
      addressLine: 'Door 5-3-19, Arundelpet',
      publicArea: 'Guntur East',
      city: 'Guntur',
      state: 'Andhra Pradesh',
      pinCode: '522002',
      deliveryRadius: 'Within 6 km (Local)',
      fssaiNumber: '20124099000112',
    },
    {
      email: 'kaveri@example.in',
      phone: '+919848200002',
      fullName: 'Kaveri Sharma',
      businessName: 'Kaveri Jewel Craft',
      slug: 'kaveri-jewel-craft',
      category: 'Handmade Jewellery',
      description: 'Bridal temple jewellery, antique matte finish necklaces, and custom silk-thread bangles.',
      addressLine: 'Road No. 12, Banjara Hills',
      publicArea: 'Banjara Hills',
      city: 'Hyderabad',
      state: 'Telangana',
      pinCode: '500034',
      deliveryRadius: 'Pan-India Courier',
    },
  ];

  for (const p of pendingDefs) {
    const user = await User.findOneAndUpdate(
      { email: p.email },
      {
        $setOnInsert: {
          fullName: p.fullName,
          email: p.email,
          phone: p.phone,
          passwordHash: sellerPass,
          role: 'SELLER',
        },
      },
      { returnDocument: 'after', upsert: true }
    );
    await Cart.findOneAndUpdate({ userId: user._id }, { $setOnInsert: { userId: user._id, items: [] } }, { upsert: true });

    const profile = await SellerProfile.findOneAndUpdate(
      { slug: p.slug },
      {
        $setOnInsert: {
          userId: user._id,
          businessName: p.businessName,
          slug: p.slug,
          businessCategory: p.category,
          description: p.description,
          addressLine: p.addressLine,
          publicArea: p.publicArea,
          city: p.city,
          state: p.state,
          pinCode: p.pinCode,
          deliveryRadius: p.deliveryRadius,
          fssaiNumber: p.fssaiNumber || null,
          womenOwnedConfirmed: true,
          approvalStatus: 'PENDING',
        },
      },
      { returnDocument: 'after', upsert: true }
    );

    await SellerApplication.findOneAndUpdate(
      { sellerProfileId: profile._id },
      {
        $setOnInsert: {
          sellerProfileId: profile._id,
          fullName: p.fullName,
          email: p.email,
          phone: p.phone,
          businessName: p.businessName,
          category: p.category,
          description: p.description,
          addressLine: p.addressLine,
          publicArea: p.publicArea,
          city: p.city,
          state: p.state,
          pinCode: p.pinCode,
          deliveryRadius: p.deliveryRadius,
          status: 'PENDING',
        },
      },
      { upsert: true }
    );
  }

  // 6. Products
  const productDefs = [
    {
      slug: 'konaseema-avakaya-pickle',
      seller: 'padmavathi-home-foods',
      category: 'homemade-food',
      name: 'Konaseema Avakaya Pickle',
      description:
        'Authentic sun-cured raw mango pickle prepared with freshly ground mustard powder, Guntur red chilli, garlic pods, and cold-pressed gingelly oil. Packed in a sterilized 500g glass jar.',
      price: 320,
      stockQuantity: 28,
      unitLabel: '500g glass jar',
      isFeatured: true,
      isMadeToOrder: false,
      moderationStatus: 'APPROVED',
      image: '/assets/images/avakaya-pickle.png',
      ratingAvg: 4.9,
      ratingCount: 18,
    },
    {
      slug: 'rose-pistachio-tea-cake',
      seller: 'lakshmis-oven-crumbs',
      category: 'bakery-desserts',
      name: 'Rose & Pistachio Cake',
      description:
        'Fragrant cardamom and organic rosewater eggless sponge topped with velvety cream frosting, crushed roasted Iranian pistachios, and dried rose petals.',
      price: 480,
      stockQuantity: 12,
      unitLabel: '500g loaf',
      isFeatured: true,
      isMadeToOrder: true,
      moderationStatus: 'APPROVED',
      image: '/assets/images/rose-pistachio-cake.png',
      ratingAvg: 4.8,
      ratingCount: 12,
    },
    {
      slug: 'mangalagiri-cotton-saree',
      seller: 'bhavani-handloom-studio',
      category: 'sarees-clothing',
      name: 'Mangalagiri Cotton Saree',
      description:
        'Pure combed cotton handloom saree woven by Mangalagiri artisans with signature Nizam zari border and rich plum-toned pallu. Includes matching unstitched blouse piece.',
      price: 1650,
      stockQuantity: 9,
      unitLabel: '6.2m with blouse',
      isFeatured: true,
      isMadeToOrder: false,
      moderationStatus: 'APPROVED',
      image: '/assets/images/mangalagiri-saree.png',
      ratingAvg: 4.9,
      ratingCount: 15,
    },
    {
      slug: 'silk-thread-jhumka-set',
      seller: 'sri-sai-craft-corner',
      category: 'handmade-jewellery',
      name: 'Silk-Thread Jhumka Set',
      description:
        'Lightweight hand-wrapped dusty rose and antique gold silk-thread jhumkas adorned with pearl drops and kundan stones. Custom colour matching available.',
      price: 290,
      stockQuantity: 22,
      unitLabel: '1 pair',
      isFeatured: true,
      isMadeToOrder: true,
      moderationStatus: 'APPROVED',
      image: '/assets/images/silk-thread-jhumkas.png',
      ratingAvg: 4.7,
      ratingCount: 9,
    },
    {
      slug: 'kanchipuram-zari-silk-saree',
      seller: 'bhavani-handloom-studio',
      category: 'sarees-clothing',
      name: 'Kanchipuram Maroon Zari Silk Saree',
      description:
        'Regal handwoven silk saree with rich antique gold zari checks and temple border. Complimentary fall and pico finishing included before dispatch.',
      price: 4850,
      stockQuantity: 4,
      unitLabel: '6.2m silk saree',
      isFeatured: true,
      isMadeToOrder: false,
      moderationStatus: 'APPROVED',
      image: '/assets/images/cotton-silk-saree.png',
      ratingAvg: 5.0,
      ratingCount: 7,
    },
    {
      slug: 'pure-ghee-besan-laddus',
      seller: 'padmavathi-home-foods',
      category: 'homemade-food',
      name: 'Pure Ghee Besan & Pistachio Laddus',
      description:
        'Slow-roasted chickpea flour laddus bound in homemade buffalo ghee, fragrant elaichi, and generous pistachio slivers. Zero refined preservatives.',
      price: 560,
      stockQuantity: 19,
      unitLabel: '500g box (12 pcs)',
      isFeatured: true,
      isMadeToOrder: false,
      moderationStatus: 'APPROVED',
      image: '/assets/images/besan-laddus.png',
      ratingAvg: 4.9,
      ratingCount: 11,
    },
    {
      slug: 'brass-inlay-keepsake-box',
      seller: 'sri-sai-craft-corner',
      category: 'home-decor-gifts',
      name: 'Brass-Inlay Keepsake Box',
      description:
        'Hand-painted heritage wooden jewellery and keepsake box finished with delicate brass inlay motifs and velvet interior lining.',
      price: 1680,
      stockQuantity: 6,
      unitLabel: '1 box',
      isFeatured: true,
      isMadeToOrder: false,
      moderationStatus: 'APPROVED',
      image: '/assets/images/brass-inlay-box.png',
      ratingAvg: 4.8,
      ratingCount: 6,
    },
    {
      slug: 'homestyle-andhra-executive-tiffin',
      seller: 'annapurna-daily-tiffins',
      category: 'daily-meals',
      name: 'Homestyle Andhra Executive Tiffin',
      description:
        'Freshly prepared daily lunch featuring steamed rice, dal pappu, seasonal vegetable fry, spicy mango pickle, curd, and crisp papad.',
      price: 210,
      stockQuantity: 30,
      unitLabel: '1 full meal box',
      isFeatured: true,
      isMadeToOrder: true,
      moderationStatus: 'APPROVED',
      image: '/assets/images/cat-daily-meals.png',
      ratingAvg: 4.7,
      ratingCount: 16,
    },
    {
      slug: 'belgian-dark-chocolate-truffle-cake',
      seller: 'bhavani-home-bakes',
      category: 'bakery-desserts',
      name: 'Belgian Dark Chocolate Truffle Cake',
      description:
        'Decadent layered eggless dark chocolate sponge coated in glossy 55% Belgian chocolate ganache. Ideal for birthdays and anniversaries.',
      price: 950,
      stockQuantity: 8,
      unitLabel: '1 kg cake',
      isFeatured: false,
      isMadeToOrder: true,
      moderationStatus: 'APPROVED',
      image: '/assets/images/cat-bakery.png',
      ratingAvg: 4.9,
      ratingCount: 10,
    },
    {
      slug: 'handcrafted-terracotta-festive-hamper',
      seller: 'sri-sai-craft-corner',
      category: 'home-decor-gifts',
      name: 'Handcrafted Terracotta Gift Hamper',
      description:
        'Curated festive gift set containing hand-painted terracotta diyas, aromatic soy candles, and woven table accents.',
      price: 840,
      stockQuantity: 15,
      unitLabel: '5-piece hamper',
      isFeatured: false,
      isMadeToOrder: false,
      moderationStatus: 'APPROVED',
      image: '/assets/images/cat-home-decor.png',
      ratingAvg: 4.6,
      ratingCount: 5,
    },
    {
      slug: 'rose-pistachio-cupcake-box',
      seller: 'lakshmis-oven-crumbs',
      category: 'bakery-desserts',
      name: 'Rose Pistachio Cupcakes',
      description: 'Box of 6 artisanal eggless cupcakes swirled with rose buttercream and roasted pistachio crumble.',
      price: 540,
      stockQuantity: 10,
      unitLabel: 'Box of 6',
      isFeatured: false,
      isMadeToOrder: true,
      moderationStatus: 'PENDING',
      image: '/assets/images/rose-pistachio-cupcakes.png',
      ratingAvg: 0,
      ratingCount: 0,
    },
    {
      slug: 'kemp-temple-bangle-pair',
      seller: 'sri-sai-craft-corner',
      category: 'handmade-jewellery',
      name: 'Kemp Temple Bangle Pair',
      description: 'Hand-set ruby kemp stone antique bangles paired beautifully with Kanchipuram silk sarees.',
      price: 1790,
      stockQuantity: 5,
      unitLabel: '1 pair',
      isFeatured: false,
      isMadeToOrder: false,
      moderationStatus: 'PENDING',
      image: '/assets/images/kemp-temple-bangles.png',
      ratingAvg: 0,
      ratingCount: 0,
    },
  ];

  const products = {};
  for (const pd of productDefs) {
    products[pd.slug] = await Product.findOneAndUpdate(
      { slug: pd.slug },
      {
        $setOnInsert: {
          sellerId: sellers[pd.seller]._id,
          categoryId: categories[pd.category]._id,
          name: pd.name,
          slug: pd.slug,
          description: pd.description,
          price: pd.price,
          stockQuantity: pd.stockQuantity,
          unitLabel: pd.unitLabel,
          isAvailable: pd.stockQuantity > 0,
          isFeatured: pd.isFeatured,
          isMadeToOrder: pd.isMadeToOrder,
          moderationStatus: pd.moderationStatus,
          ratingAvg: pd.ratingAvg,
          ratingCount: pd.ratingCount,
          images: [{ imageUrl: pd.image, altText: pd.name, isPrimary: true, sortOrder: 0 }],
        },
      },
      { returnDocument: 'after', upsert: true }
    );
  }

  // 7. Customer Address
  let kavyaAddress = await Address.findOne({ userId: kavya._id });
  if (!kavyaAddress) {
    kavyaAddress = await Address.create({
      userId: kavya._id,
      label: 'Home',
      recipientName: 'Kavya Reddy',
      phone: '+919848011122',
      line1: 'Flat 402, Lakshmi Residency',
      line2: 'Near Benz Circle',
      area: 'MG Road',
      city: 'Vijayawada',
      state: 'Andhra Pradesh',
      pinCode: '520010',
      isDefault: true,
    });
  }

  // 8. Seed Orders & Payments
  const orderSeeds = [
    {
      orderNumber: 'HN-4092',
      customerId: kavya._id,
      addressId: kavyaAddress._id,
      shippingSnapshot: {
        label: 'Home',
        recipientName: 'Kavya Reddy',
        phone: '+919848011122',
        line1: 'Flat 402, Lakshmi Residency',
        area: 'MG Road',
        city: 'Vijayawada',
        state: 'Andhra Pradesh',
        pinCode: '520010',
      },
      status: 'PROCESSING',
      subtotal: 4850,
      deliveryFee: 0,
      totalAmount: 4850,
      paymentStatus: 'PAID',
      paymentMethod: 'RAZORPAY',
      estimatedDispatch: 'Tomorrow, 4:00 PM',
      createdAt: new Date('2026-12-18T10:30:00Z'),
      items: [
        {
          productId: products['kanchipuram-zari-silk-saree']._id,
          sellerId: sellers['bhavani-handloom-studio']._id,
          productName: 'Kanchipuram Maroon Zari Silk Saree',
          productImage: '/assets/images/cotton-silk-saree.png',
          unitPrice: 4850,
          quantity: 1,
          lineTotal: 4850,
          itemStatus: 'PROCESSING',
          customNote: 'Include fall & pico finishing',
        },
      ],
      paymentRef: 'pay_seed_4092',
    },
    {
      orderNumber: 'HN-4088',
      customerId: kavya._id,
      addressId: kavyaAddress._id,
      shippingSnapshot: {
        label: 'Home',
        recipientName: 'Kavya Reddy',
        phone: '+919848011122',
        line1: 'Flat 402, Lakshmi Residency',
        area: 'MG Road',
        city: 'Vijayawada',
        state: 'Andhra Pradesh',
        pinCode: '520010',
      },
      status: 'SHIPPED',
      subtotal: 950,
      deliveryFee: 60,
      totalAmount: 1010,
      paymentStatus: 'PAID',
      paymentMethod: 'RAZORPAY',
      estimatedDispatch: 'Today, 5:30 PM - 6:30 PM',
      createdAt: new Date('2026-11-22T09:15:00Z'),
      items: [
        {
          productId: products['belgian-dark-chocolate-truffle-cake']._id,
          sellerId: sellers['bhavani-home-bakes']._id,
          productName: 'Belgian Dark Chocolate Truffle Cake',
          productImage: '/assets/images/cat-bakery.png',
          unitPrice: 950,
          quantity: 1,
          lineTotal: 950,
          itemStatus: 'SHIPPED',
        },
      ],
      paymentRef: 'pay_seed_4088',
    },
    {
      orderNumber: 'HN-4075',
      customerId: ananya._id,
      shippingSnapshot: {
        label: 'Home',
        recipientName: 'Ananya Kulkarni',
        phone: '+919848022233',
        line1: 'Plot 19, Jubilee Hills',
        area: 'Jubilee Hills',
        city: 'Hyderabad',
        state: 'Telangana',
        pinCode: '500033',
      },
      status: 'DELIVERED',
      subtotal: 2210,
      deliveryFee: 0,
      totalAmount: 2210,
      paymentStatus: 'PAID',
      paymentMethod: 'RAZORPAY',
      createdAt: new Date('2026-10-14T14:20:00Z'),
      items: [
        {
          productId: products['mangalagiri-cotton-saree']._id,
          sellerId: sellers['bhavani-handloom-studio']._id,
          productName: 'Mangalagiri Cotton Saree',
          productImage: '/assets/images/mangalagiri-saree.png',
          unitPrice: 1650,
          quantity: 1,
          lineTotal: 1650,
          itemStatus: 'DELIVERED',
        },
        {
          productId: products['pure-ghee-besan-laddus']._id,
          sellerId: sellers['padmavathi-home-foods']._id,
          productName: 'Pure Ghee Besan & Pistachio Laddus',
          productImage: '/assets/images/besan-laddus.png',
          unitPrice: 560,
          quantity: 1,
          lineTotal: 560,
          itemStatus: 'DELIVERED',
        },
      ],
      paymentRef: 'pay_seed_4075',
    },
    {
      orderNumber: 'HN-4095',
      customerId: kavya._id,
      addressId: kavyaAddress._id,
      shippingSnapshot: {
        label: 'Home',
        recipientName: 'Kavya Reddy',
        phone: '+919848011122',
        line1: 'Flat 402, Lakshmi Residency',
        area: 'MG Road',
        city: 'Vijayawada',
        state: 'Andhra Pradesh',
        pinCode: '520010',
      },
      status: 'PENDING',
      subtotal: 1650,
      deliveryFee: 0,
      totalAmount: 1650,
      paymentStatus: 'PAID',
      paymentMethod: 'RAZORPAY',
      estimatedDispatch: 'Due: 22 Dec',
      createdAt: new Date('2026-12-20T08:00:00Z'),
      items: [
        {
          productId: products['mangalagiri-cotton-saree']._id,
          sellerId: sellers['bhavani-handloom-studio']._id,
          productName: 'Mangalagiri Cotton Saree',
          productImage: '/assets/images/mangalagiri-saree.png',
          unitPrice: 1650,
          quantity: 1,
          lineTotal: 1650,
          itemStatus: 'PENDING',
        },
      ],
      paymentRef: 'pay_seed_4095',
    },
  ];

  for (const od of orderSeeds) {
    const existing = await Order.findOne({ orderNumber: od.orderNumber });
    if (existing) continue;
    const { paymentRef, ...orderData } = od;
    const created = await Order.create(orderData);
    await Payment.create({
      orderId: created._id,
      userId: created.customerId,
      provider: 'RAZORPAY',
      providerOrderId: `order_${od.orderNumber.toLowerCase()}`,
      providerPaymentId: paymentRef,
      amount: created.totalAmount,
      currency: 'INR',
      status: 'PAID',
      method: 'RAZORPAY',
      createdAt: created.createdAt,
    });
  }

  // 9. Wishlist & Cart for Kavya
  for (const slug of ['silk-thread-jhumka-set', 'konaseema-avakaya-pickle', 'brass-inlay-keepsake-box']) {
    await WishlistItem.findOneAndUpdate(
      { userId: kavya._id, productId: products[slug]._id },
      { $setOnInsert: { userId: kavya._id, productId: products[slug]._id } },
      { upsert: true }
    );
  }

  const kavyaCart = await Cart.findOne({ userId: kavya._id });
  if (kavyaCart && kavyaCart.items.length === 0) {
    kavyaCart.items = [
      { productId: products['rose-pistachio-tea-cake']._id, quantity: 1 },
      { productId: products['pure-ghee-besan-laddus']._id, quantity: 1 },
    ];
    await kavyaCart.save();
  }

  // 10. Custom Order Request
  const reqCount = await CustomRequest.countDocuments({ sellerId: sellers['bhavani-handloom-studio']._id });
  if (reqCount === 0) {
    await CustomRequest.create({
      customerId: ananya._id,
      sellerId: sellers['bhavani-handloom-studio']._id,
      title: 'Bridal Saree Trio + Matching Blouse Stitching',
      description:
        'Needs plum and antique gold zari border matching across three handloom sarees for a January family wedding.',
      neededByDate: new Date('2027-01-10'),
      budgetEstimate: 14000,
      status: 'NEW',
    });
  }

  // 11. Reviews
  await Review.findOneAndUpdate(
    { productId: products['konaseema-avakaya-pickle']._id, userId: kavya._id },
    {
      $setOnInsert: {
        productId: products['konaseema-avakaya-pickle']._id,
        userId: kavya._id,
        rating: 5,
        comment: 'Tastes exactly like grandmother makes at home. Perfect balance of mustard and spice.',
        isVerifiedPurchase: true,
      },
    },
    { upsert: true }
  );

  await Review.findOneAndUpdate(
    { productId: products['mangalagiri-cotton-saree']._id, userId: ananya._id },
    {
      $setOnInsert: {
        productId: products['mangalagiri-cotton-saree']._id,
        userId: ananya._id,
        rating: 5,
        comment: 'Soft handloom weave and crisp zari border. Arrived neatly folded with fall and pico done.',
        isVerifiedPurchase: true,
      },
    },
    { upsert: true }
  );

  // 12. Notifications
  const notifCount = await Notification.countDocuments();
  if (notifCount === 0) {
    await Notification.insertMany([
      {
        userId: kavya._id,
        title: 'Order #HN-4092 Is Being Prepared',
        message: 'Bhavani Handloom Studio is finishing fall & pico for your Kanchipuram saree.',
        type: 'ORDER',
        link: '/customer-dashboard?tab=orders',
      },
      {
        userId: sellers['bhavani-handloom-studio'].userId,
        title: 'New Incoming Order #HN-4095',
        message: 'Kavya Reddy ordered Mangalagiri Cotton Saree (₹1,650). Please accept or review.',
        type: 'ORDER',
        link: '/seller-dashboard',
      },
      {
        userId: admin._id,
        title: '2 Seller KYC Applications Pending',
        message: 'Satyavati Traditional Sweets and Kaveri Jewel Craft are awaiting verification.',
        type: 'ADMIN_KYC',
        link: '/admin-dashboard',
      },
    ]);
  }

  console.log('HerNest Market MongoDB seed completed successfully.');
  console.log('Demo Accounts:');
  console.log('  Admin:    admin@hernestmarket.in / Admin@12345');
  console.log('  Seller:   bhavani.handloom@hernestmarket.in / Seller@12345');
  console.log('  Customer: kavya.reddy@example.in / Customer@12345');

  if (closeConnection) {
    await disconnectDB();
  }
}

if (require.main === module) {
  seedDatabase({ closeConnection: true }).catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  });
}

module.exports = { seedDatabase };
