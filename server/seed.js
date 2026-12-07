/**
 * seed.js
 * Idempotent database seed script for Swiggy Campus.
 * Clears existing rows (resetting SERIAL IDs) and populates demo users,
 * 5 campus restaurants, and 8-10 menu items per restaurant.
 *
 * Usage: node seed.js
 */

require('dotenv').config();
const bcrypt = require('bcryptjs');
const { pool } = require('./db');

const DEMO_PASSWORD = 'password123';

const RESTAURANTS_DATA = [
  {
    owner: {
      name: 'Imran Khan',
      email: 'owner1@campus.com',
      phone: '9811001101',
    },
    name: 'Biryani Junction',
    cuisine: 'Biryani, Mughlai',
    location: 'Near Main Gate',
    image_url: 'https://picsum.photos/seed/biryani-junction/400/300',
    rating: 4.4,
    delivery_mins: 25,
    min_order: 100,
    is_open: true,
    items: [
      {
        category: 'Starters',
        name: 'Paneer Tikka',
        description: 'Charcoal-grilled cottage cheese cubes marinated in spiced yogurt.',
        price: 160,
        is_veg: true,
        image_url: 'https://picsum.photos/seed/paneer-tikka/400/300',
        in_stock: true,
      },
      {
        category: 'Starters',
        name: 'Chicken 65',
        description: 'Crispy spiced fried chicken tossed with curry leaves and green chillies.',
        price: 190,
        is_veg: false,
        image_url: 'https://picsum.photos/seed/chicken-65/400/300',
        in_stock: true,
      },
      {
        category: 'Starters',
        name: 'Seekh Kebab',
        description: 'Juicy minced chicken skewers seasoned with mint and garam masala.',
        price: 210,
        is_veg: false,
        image_url: 'https://picsum.photos/seed/seekh-kebab/400/300',
        in_stock: false, // Marked out of stock to demonstrate unavailable state
      },
      {
        category: 'Biryani',
        name: 'Hyderabadi Chicken Dum Biryani',
        description: 'Fragrant basmati rice slow-cooked with marinated chicken and saffron.',
        price: 240,
        is_veg: false,
        image_url: 'https://picsum.photos/seed/chicken-biryani/400/300',
        in_stock: true,
      },
      {
        category: 'Biryani',
        name: 'Subz Veg Dum Biryani',
        description: 'Aromatic long-grain rice layered with seasonal vegetables and caramelized onions.',
        price: 180,
        is_veg: true,
        image_url: 'https://picsum.photos/seed/veg-biryani/400/300',
        in_stock: true,
      },
      {
        category: 'Biryani',
        name: 'Egg Masala Biryani',
        description: 'Spiced boiled eggs nestled in flavourful dum-cooked biryani rice.',
        price: 190,
        is_veg: false,
        image_url: 'https://picsum.photos/seed/egg-biryani/400/300',
        in_stock: true,
      },
      {
        category: 'Biryani',
        name: 'Paneer Makhani Biryani',
        description: 'Rich butter-tomato paneer gravy layered with fragrant basmati rice.',
        price: 220,
        is_veg: true,
        image_url: 'https://picsum.photos/seed/paneer-biryani/400/300',
        in_stock: true,
      },
      {
        category: 'Sides & Beverages',
        name: 'Burhani Raita',
        description: 'Chilled spiced yogurt with roasted cumin and fresh coriander.',
        price: 45,
        is_veg: true,
        image_url: 'https://picsum.photos/seed/raita/400/300',
        in_stock: true,
      },
      {
        category: 'Sides & Beverages',
        name: 'Sweet Rose Lassi',
        description: 'Thick churned yogurt drink lightly sweetened with rose syrup.',
        price: 70,
        is_veg: true,
        image_url: 'https://picsum.photos/seed/rose-lassi/400/300',
        in_stock: true,
      },
    ],
  },
  {
    owner: {
      name: 'Karthik Nair',
      email: 'owner2@campus.com',
      phone: '9811001102',
    },
    name: 'Dosa Corner',
    cuisine: 'South Indian',
    location: 'Academic Block Plaza',
    image_url: 'https://picsum.photos/seed/dosa-corner/400/300',
    rating: 4.3,
    delivery_mins: 20,
    min_order: 60,
    is_open: true,
    items: [
      {
        category: 'Dosas',
        name: 'Classic Masala Dosa',
        description: 'Crispy rice crepe stuffed with spiced potato masala, sambar, and chutneys.',
        price: 90,
        is_veg: true,
        image_url: 'https://picsum.photos/seed/masala-dosa/400/300',
        in_stock: true,
      },
      {
        category: 'Dosas',
        name: 'Mysore Ghee Roast Dosa',
        description: 'Golden ghee-roasted dosa brushed with spicy red garlic chutney.',
        price: 120,
        is_veg: true,
        image_url: 'https://picsum.photos/seed/ghee-dosa/400/300',
        in_stock: true,
      },
      {
        category: 'Dosas',
        name: 'Paneer Schezwan Dosa',
        description: 'Fusion dosa loaded with grated paneer and tangy schezwan sauce.',
        price: 140,
        is_veg: true,
        image_url: 'https://picsum.photos/seed/paneer-dosa/400/300',
        in_stock: true,
      },
      {
        category: 'Dosas',
        name: 'Egg Pepper Dosa',
        description: 'Savory dosa topped with beaten egg, crushed black pepper, and onions.',
        price: 110,
        is_veg: false,
        image_url: 'https://picsum.photos/seed/egg-dosa/400/300',
        in_stock: true,
      },
      {
        category: 'Idli & Vada',
        name: 'Steamed Idli (3 Pcs)',
        description: 'Soft steamed rice cakes served hot with piping sambar and coconut chutney.',
        price: 60,
        is_veg: true,
        image_url: 'https://picsum.photos/seed/idli-plate/400/300',
        in_stock: true,
      },
      {
        category: 'Idli & Vada',
        name: 'Medu Vada (2 Pcs)',
        description: 'Crispy lentil doughnuts spiced with black pepper and curry leaves.',
        price: 65,
        is_veg: true,
        image_url: 'https://picsum.photos/seed/medu-vada/400/300',
        in_stock: true,
      },
      {
        category: 'Idli & Vada',
        name: 'Ghee Podi Idli',
        description: 'Mini idlis tossed in aromatic gunpowder spice mix and pure desi ghee.',
        price: 85,
        is_veg: true,
        image_url: 'https://picsum.photos/seed/podi-idli/400/300',
        in_stock: true,
      },
      {
        category: 'Beverages',
        name: 'Madras Filter Coffee',
        description: 'Strong traditional decoction coffee frothed with hot milk.',
        price: 40,
        is_veg: true,
        image_url: 'https://picsum.photos/seed/filter-coffee/400/300',
        in_stock: true,
      },
      {
        category: 'Beverages',
        name: 'Spiced Buttermilk',
        description: 'Refreshing chaas tempered with mustard seeds, ginger, and curry leaves.',
        price: 35,
        is_veg: true,
        image_url: 'https://picsum.photos/seed/buttermilk/400/300',
        in_stock: true,
      },
    ],
  },
  {
    owner: {
      name: 'Tenzing Sherpa',
      email: 'owner3@campus.com',
      phone: '9811001103',
    },
    name: 'Wok & Roll',
    cuisine: 'Chinese, Momos',
    location: 'Student Activity Centre',
    image_url: 'https://picsum.photos/seed/wok-and-roll/400/300',
    rating: 4.2,
    delivery_mins: 30,
    min_order: 99,
    is_open: true,
    items: [
      {
        category: 'Momos',
        name: 'Veg Steamed Momos (6 Pcs)',
        description: 'Delicate dumplings stuffed with finely chopped cabbage, carrot, and ginger.',
        price: 90,
        is_veg: true,
        image_url: 'https://picsum.photos/seed/veg-momos/400/300',
        in_stock: true,
      },
      {
        category: 'Momos',
        name: 'Chicken Kurkure Momos (6 Pcs)',
        description: 'Crunchy cornflake-coated fried chicken momos with fiery red chutney.',
        price: 140,
        is_veg: false,
        image_url: 'https://picsum.photos/seed/chicken-momos/400/300',
        in_stock: true,
      },
      {
        category: 'Momos',
        name: 'Paneer Tandoori Momos (6 Pcs)',
        description: 'Smoky tandoor-charred paneer momos drizzled with mint mayo.',
        price: 135,
        is_veg: true,
        image_url: 'https://picsum.photos/seed/tandoori-momos/400/300',
        in_stock: true,
      },
      {
        category: 'Noodles & Rice',
        name: 'Veg Hakka Noodles',
        description: 'Wok-tossed noodles with crunchy bell peppers, cabbage, and soy sauce.',
        price: 130,
        is_veg: true,
        image_url: 'https://picsum.photos/seed/hakka-noodles/400/300',
        in_stock: true,
      },
      {
        category: 'Noodles & Rice',
        name: 'Chicken Schezwan Fried Rice',
        description: 'Spicy wok-fried rice with diced chicken, egg, and house schezwan paste.',
        price: 170,
        is_veg: false,
        image_url: 'https://picsum.photos/seed/fried-rice/400/300',
        in_stock: true,
      },
      {
        category: 'Noodles & Rice',
        name: 'Chilli Garlic Noodles',
        description: 'Bold stir-fried noodles infused with roasted garlic and red chilli flakes.',
        price: 145,
        is_veg: true,
        image_url: 'https://picsum.photos/seed/chilli-noodles/400/300',
        in_stock: true,
      },
      {
        category: 'Starters',
        name: 'Crispy Chilli Paneer',
        description: 'Batter-fried paneer cubes glazed in sweet and spicy chilli soy sauce.',
        price: 180,
        is_veg: true,
        image_url: 'https://picsum.photos/seed/chilli-paneer/400/300',
        in_stock: true,
      },
      {
        category: 'Starters',
        name: 'Honey Chilli Chicken',
        description: 'Golden chicken strips tossed in sesame honey chilli glaze.',
        price: 210,
        is_veg: false,
        image_url: 'https://picsum.photos/seed/honey-chicken/400/300',
        in_stock: true,
      },
      {
        category: 'Starters',
        name: 'Veg Spring Rolls (4 Pcs)',
        description: 'Crispy golden rolls packed with spiced glass noodles and veggies.',
        price: 110,
        is_veg: true,
        image_url: 'https://picsum.photos/seed/spring-rolls/400/300',
        in_stock: true,
      },
    ],
  },
  {
    owner: {
      name: 'Rohan Mehta',
      email: 'owner4@campus.com',
      phone: '9811001104',
    },
    name: 'Pizza Point',
    cuisine: 'Pizza, Fast Food',
    location: 'Hostel Road',
    image_url: 'https://picsum.photos/seed/pizza-point/400/300',
    rating: 4.1,
    delivery_mins: 30,
    min_order: 120,
    is_open: true,
    items: [
      {
        category: 'Pizzas',
        name: 'Margherita Classic (8")',
        description: 'Hand-stretched crust with San Marzano style tomato sauce and mozzarella.',
        price: 150,
        is_veg: true,
        image_url: 'https://picsum.photos/seed/margherita-pizza/400/300',
        in_stock: true,
      },
      {
        category: 'Pizzas',
        name: 'Farmhouse Veggie Pizza (8")',
        description: 'Loaded with bell peppers, sweet corn, mushrooms, and red onions.',
        price: 210,
        is_veg: true,
        image_url: 'https://picsum.photos/seed/farmhouse-pizza/400/300',
        in_stock: true,
      },
      {
        category: 'Pizzas',
        name: 'Peri Peri Chicken Pizza (8")',
        description: 'Spicy peri-peri grilled chicken, jalapenos, and melted cheddar-mozzarella.',
        price: 260,
        is_veg: false,
        image_url: 'https://picsum.photos/seed/chicken-pizza/400/300',
        in_stock: true,
      },
      {
        category: 'Pizzas',
        name: 'BBQ Chicken Overload (8")',
        description: 'Smoky barbecue chicken chunks with caramelized onions and extra cheese.',
        price: 280,
        is_veg: false,
        image_url: 'https://picsum.photos/seed/bbq-pizza/400/300',
        in_stock: true,
      },
      {
        category: 'Sides & Burgers',
        name: 'Cheesy Garlic Bread (4 Pcs)',
        description: 'Toasted baguette slices topped with herb garlic butter and bubbling cheese.',
        price: 110,
        is_veg: true,
        image_url: 'https://picsum.photos/seed/garlic-bread/400/300',
        in_stock: true,
      },
      {
        category: 'Sides & Burgers',
        name: 'Crispy Aloo Tikki Burger',
        description: 'Spiced potato patty with lettuce, tomato, and tangy mint mayo in a brioche bun.',
        price: 85,
        is_veg: true,
        image_url: 'https://picsum.photos/seed/veg-burger/400/300',
        in_stock: true,
      },
      {
        category: 'Sides & Burgers',
        name: 'Crunchy Chicken Burger',
        description: 'Crispy fried chicken fillet with coleslaw and smoky chipotle dressing.',
        price: 135,
        is_veg: false,
        image_url: 'https://picsum.photos/seed/chicken-burger/400/300',
        in_stock: true,
      },
      {
        category: 'Sides & Burgers',
        name: 'Peri Peri French Fries',
        description: 'Golden salted fries dusted with zesty peri-peri seasoning.',
        price: 90,
        is_veg: true,
        image_url: 'https://picsum.photos/seed/peri-fries/400/300',
        in_stock: true,
      },
      {
        category: 'Beverages',
        name: 'Choco Lava Cake',
        description: 'Warm chocolate cake with a molten dark fudge center.',
        price: 95,
        is_veg: true,
        image_url: 'https://picsum.photos/seed/choco-lava/400/300',
        in_stock: false, // Second out-of-stock item example
      },
    ],
  },
  {
    owner: {
      name: 'Priya Verma',
      email: 'owner5@campus.com',
      phone: '9811001105',
    },
    name: 'Chai & Chill',
    cuisine: 'Beverages, Snacks, Rolls',
    location: 'Central Lawn',
    image_url: 'https://picsum.photos/seed/chai-and-chill/400/300',
    rating: 4.5,
    delivery_mins: 15,
    min_order: 40,
    is_open: true,
    items: [
      {
        category: 'Beverages',
        name: 'Adrak Masala Chai',
        description: 'Strong Assam tea brewed with fresh crushed ginger and green cardamom.',
        price: 30,
        is_veg: true,
        image_url: 'https://picsum.photos/seed/masala-chai/400/300',
        in_stock: true,
      },
      {
        category: 'Beverages',
        name: 'Thick Cold Coffee',
        description: 'Chilled espresso blended with vanilla ice cream and cocoa dust.',
        price: 80,
        is_veg: true,
        image_url: 'https://picsum.photos/seed/cold-coffee/400/300',
        in_stock: true,
      },
      {
        category: 'Beverages',
        name: 'Fresh Lime Mint Cooler',
        description: 'Sparkling nimbu pani muddled with fresh mint leaves and black salt.',
        price: 50,
        is_veg: true,
        image_url: 'https://picsum.photos/seed/lime-cooler/400/300',
        in_stock: true,
      },
      {
        category: 'Snacks',
        name: 'Hostel Special Cheese Maggi',
        description: 'Classic midnight-style masala Maggi loaded with melted cheese and peas.',
        price: 65,
        is_veg: true,
        image_url: 'https://picsum.photos/seed/cheese-maggi/400/300',
        in_stock: true,
      },
      {
        category: 'Snacks',
        name: 'Bun Maska',
        description: 'Soft toasted sweet bun slathered generously with creamy salted butter.',
        price: 40,
        is_veg: true,
        image_url: 'https://picsum.photos/seed/bun-maska/400/300',
        in_stock: true,
      },
      {
        category: 'Snacks',
        name: 'Punjabi Samosa (2 Pcs)',
        description: 'Flaky golden pastry filled with spiced potatoes and green peas.',
        price: 40,
        is_veg: true,
        image_url: 'https://picsum.photos/seed/samosa/400/300',
        in_stock: true,
      },
      {
        category: 'Rolls',
        name: 'Paneer Tikka Kathi Roll',
        description: 'Flaky paratha wrapped around smoky paneer tikka, onions, and mint chutney.',
        price: 120,
        is_veg: true,
        image_url: 'https://picsum.photos/seed/paneer-roll/400/300',
        in_stock: true,
      },
      {
        category: 'Rolls',
        name: 'Double Egg Chicken Roll',
        description: 'Street-style egg-coated paratha stuffed with spiced chicken and tangy sauces.',
        price: 145,
        is_veg: false,
        image_url: 'https://picsum.photos/seed/chicken-roll/400/300',
        in_stock: true,
      },
    ],
  },
];

async function seed() {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Clear all tables safely and reset SERIAL primary keys to 1
    await client.query(
      'TRUNCATE TABLE order_items, orders, menu_items, restaurants, users RESTART IDENTITY CASCADE'
    );

    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

    // 1. Insert demo customer
    await client.query(
      `INSERT INTO users (name, email, phone, password_hash, role)
       VALUES ($1, $2, $3, $4, $5)`,
      ['Aarav Sharma', 'student@campus.com', '9876543210', passwordHash, 'customer']
    );

    // 2. Insert 5 restaurant owners, their restaurants, and menu items
    for (const rest of RESTAURANTS_DATA) {
      const ownerResult = await client.query(
        `INSERT INTO users (name, email, phone, password_hash, role)
         VALUES ($1, $2, $3, $4, 'restaurant')
         RETURNING id`,
        [rest.owner.name, rest.owner.email, rest.owner.phone, passwordHash]
      );
      const ownerId = ownerResult.rows[0].id;

      const restResult = await client.query(
        `INSERT INTO restaurants (owner_id, name, cuisine, location, image_url, rating, delivery_mins, min_order, is_open)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING id`,
        [
          ownerId,
          rest.name,
          rest.cuisine,
          rest.location,
          rest.image_url,
          rest.rating,
          rest.delivery_mins,
          rest.min_order,
          rest.is_open,
        ]
      );
      const restaurantId = restResult.rows[0].id;

      for (const item of rest.items) {
        await client.query(
          `INSERT INTO menu_items (restaurant_id, category, name, description, price, is_veg, image_url, in_stock)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            restaurantId,
            item.category,
            item.name,
            item.description,
            item.price,
            item.is_veg,
            item.image_url,
            item.in_stock,
          ]
        );
      }
    }

    await client.query('COMMIT');

    console.log('\nDatabase seeded successfully!\n');
    console.log('--- Demo Logins (password for all: password123) ---');
    console.log('Customer : student@campus.com');
    RESTAURANTS_DATA.forEach((r) => {
      console.log(`Owner    : ${r.owner.email}  -> ${r.name}`);
    });
    console.log('-----------------------------------------------------\n');
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '42P01') {
      console.error('Tables do not exist yet. Run schema.sql first (psql -f schema.sql).');
    } else {
      console.error('Seed failed:', err);
    }
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
