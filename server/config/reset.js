import "./dotenv.js";
import { pool } from "./database.js";
import { locations, events } from "../data/hackathons.js";

async function createTables() {
  const createTablesQuery = `
    DROP TABLE IF EXISTS events;
    DROP TABLE IF EXISTS locations;

    CREATE TABLE IF NOT EXISTS locations (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      city VARCHAR(255) NOT NULL,
      state VARCHAR(255) NOT NULL,
      neighborhood VARCHAR(255),
      address VARCHAR(255),
      image TEXT,
      description TEXT NOT NULL,
      slug VARCHAR(255) UNIQUE NOT NULL
    );

    CREATE TABLE IF NOT EXISTS events (
      id SERIAL PRIMARY KEY,
      location_id INTEGER NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
      title VARCHAR(255) NOT NULL,
      organizer VARCHAR(255),
      start_date DATE NOT NULL,
      end_date DATE,
      theme VARCHAR(255),
      event_type VARCHAR(255),
      eligibility VARCHAR(255),
      prize VARCHAR(255),
      status VARCHAR(255),
      description TEXT NOT NULL,
      source_url TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;

  try {
    await pool.query(createTablesQuery);
    console.log("🎉 locations and events tables created successfully");
  } catch (err) {
    console.error("⚠️ error creating tables", err);
  }
}

async function seedLocationsTable() {
  const locationIdBySlug = {};

  for (const location of locations) {
    const insertQuery = {
      text: `
        INSERT INTO locations 
          (name, city, state, neighborhood, address, image, description, slug)
        VALUES 
          ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING id;
      `,
      values: [
        location.name,
        location.city,
        location.state,
        location.neighborhood,
        location.address,
        location.image,
        location.description,
        location.slug
      ]
    };

    try {
      const result = await pool.query(insertQuery);
      locationIdBySlug[location.slug] = result.rows[0].id;
      console.log(`✅ ${location.name} added successfully`);
    } catch (err) {
      console.error(`⚠️ error inserting location: ${location.name}`, err);
    }
  }

  return locationIdBySlug;
}

async function seedEventsTable(locationIdBySlug) {
  for (const event of events) {
    const locationId = locationIdBySlug[event.locationSlug];

    if (!locationId) {
      console.error(`⚠️ no location found for event: ${event.title}`);
      continue;
    }

    const insertQuery = {
      text: `
        INSERT INTO events 
          (
            location_id,
            title,
            organizer,
            start_date,
            end_date,
            theme,
            event_type,
            eligibility,
            prize,
            status,
            description,
            source_url
          )
        VALUES 
          ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12);
      `,
      values: [
        locationId,
        event.title,
        event.organizer,
        event.startDate,
        event.endDate,
        event.theme,
        event.eventType,
        event.eligibility,
        event.prize,
        event.status,
        event.description,
        event.sourceUrl
      ]
    };

    try {
      await pool.query(insertQuery);
      console.log(`✅ ${event.title} added successfully`);
    } catch (err) {
      console.error(`⚠️ error inserting event: ${event.title}`, err);
    }
  }
}

async function resetDatabase() {
  try {
    await createTables();
    const locationIdBySlug = await seedLocationsTable();
    await seedEventsTable(locationIdBySlug);
    console.log("🚀 HackAtlas database seeded successfully");
  } catch (err) {
    console.error("⚠️ error resetting HackAtlas database", err);
  } finally {
    await pool.end();
  }
}

resetDatabase();