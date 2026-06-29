const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const { Pool } = require("pg");

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

app.get("/", (req, res) => {
  res.send("VoyageFlow backend is running");
});

app.get("/api/test-db", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW() AS current_time");

    res.json({
      success: true,
      message: "Connected to PostgreSQL",
      time: result.rows[0].current_time,
    });
  } catch (error) {
    console.error("Database connection error:", error);

    res.status(500).json({
      success: false,
      message: "Database connection failed",
      error: error.message,
      detail: error.detail || null,
      code: error.code || null,
    });
  }
});

const tableConfigs = [
  {
    routes: ["customers"],
    table: "customers",
    primaryKeys: ["customer_id"],
    autoId: true,
    fields: [
      "customer_id",
      "first_name",
      "last_name",
      "email",
      "phone",
      "birth_date",
      "passport_number",
      "country",
      "phone_verified",
      "preferred_destination",
    ],
    required: [
      "first_name",
      "last_name",
      "email",
      "phone",
      "birth_date",
      "passport_number",
    ],
    aliases: {
      customer_id: ["customerId", "id"],
      first_name: ["firstName"],
      last_name: ["lastName"],
      birth_date: ["birthDate"],
      passport_number: ["passportNumber"],
      phone_verified: ["phoneVerified"],
      preferred_destination: ["preferredDestination"],
    },
  },
  {
    routes: ["agents"],
    table: "agents",
    primaryKeys: ["agent_id"],
    autoId: true,
    fields: [
      "agent_id",
      "first_name",
      "last_name",
      "email",
      "phone",
      "commission_rate",
      "is_active",
    ],
    required: [
      "first_name",
      "last_name",
      "email",
      "phone",
      "commission_rate",
    ],
    aliases: {
      agent_id: ["agentId", "id"],
      first_name: ["firstName"],
      last_name: ["lastName"],
      commission_rate: ["commissionRate"],
      is_active: ["isActive", "status"],
    },
  },
  {
    routes: ["destinations"],
    table: "destinations",
    primaryKeys: ["destination_id"],
    autoId: true,
    fields: [
      "destination_id",
      "country",
      "city",
      "description",
      "popularity_score",
      "best_season",
    ],
    required: ["country", "city"],
    aliases: {
      destination_id: ["destinationId", "id"],
      popularity_score: ["popularityScore"],
      best_season: ["bestSeason"],
    },
  },
  {
    routes: ["hotels"],
    table: "hotels",
    primaryKeys: ["hotel_id"],
    autoId: true,
    fields: [
      "hotel_id",
      "hotel_name",
      "rating",
      "price_per_night",
      "destination_id",
      "base_price_per_night",
      "location",
      "address",
      "description",
      "image_url",
      "average_rating",
      "review_count",
    ],
    required: ["hotel_name", "rating", "price_per_night", "destination_id"],
    aliases: {
      hotel_id: ["hotelId", "id"],
      hotel_name: ["hotelName", "name"],
      price_per_night: ["pricePerNight"],
      destination_id: ["destinationId"],
      base_price_per_night: ["basePricePerNight"],
      image_url: ["imageUrl"],
      average_rating: ["averageRating"],
      review_count: ["reviewCount"],
    },
  },
  {
    routes: ["flights"],
    table: "flights",
    primaryKeys: ["flight_id"],
    autoId: true,
    fields: [
      "flight_id",
      "airline",
      "origin",
      "departure_date",
      "return_date",
      "price",
      "destination_id",
      "seats_available",
      "is_cancelled",
    ],
    required: [
      "airline",
      "origin",
      "departure_date",
      "return_date",
      "price",
      "destination_id",
    ],
    aliases: {
      flight_id: ["flightId", "id"],
      departure_date: ["departureDate"],
      return_date: ["returnDate"],
      destination_id: ["destinationId"],
      seats_available: ["seatsAvailable"],
      is_cancelled: ["isCancelled"],
    },
  },
  {
    routes: ["vacationpackages", "packages"],
    table: "vacationpackages",
    primaryKeys: ["package_id"],
    autoId: true,
    fields: [
      "package_id",
      "package_name",
      "start_date",
      "end_date",
      "price_per_person",
      "hotel_id",
      "flight_id",
      "destination_id",
      "description",
      "is_active",
    ],
    required: [
      "package_name",
      "start_date",
      "end_date",
      "price_per_person",
      "hotel_id",
      "flight_id",
      "destination_id",
    ],
    aliases: {
      package_id: ["packageId", "id"],
      package_name: ["packageName", "name"],
      start_date: ["startDate"],
      end_date: ["endDate"],
      price_per_person: ["pricePerPerson"],
      hotel_id: ["hotelId"],
      flight_id: ["flightId"],
      destination_id: ["destinationId"],
      is_active: ["isActive", "status"],
    },
  },
  {
    routes: ["bookings"],
    table: "bookings",
    primaryKeys: ["booking_id"],
    autoId: true,
    fields: [
      "booking_id",
      "booking_date",
      "travelers_count",
      "status",
      "customer_id",
      "package_id",
      "agent_id",
      "entry_date",
      "end_date",
      "payment_id",
      "last_modified_at",
      "notes",
    ],
    required: [
      "booking_date",
      "travelers_count",
      "status",
      "customer_id",
      "package_id",
      "agent_id",
      "entry_date",
      "end_date",
    ],
    aliases: {
      booking_id: ["bookingId", "id"],
      booking_date: ["bookingDate"],
      travelers_count: ["travelersCount"],
      customer_id: ["customerId"],
      package_id: ["packageId"],
      agent_id: ["agentId"],
      entry_date: ["entryDate"],
      end_date: ["endDate"],
      payment_id: ["paymentId"],
      last_modified_at: ["lastModifiedAt"],
    },
  },
  {
    routes: ["payments"],
    table: "payments",
    primaryKeys: ["payment_id"],
    autoId: true,
    fields: [
      "payment_id",
      "amount",
      "payment_date",
      "payment_method",
      "payment_status",
      "booking_id",
      "total_amount",
      "payment_reference_code",
      "processed_at",
    ],
    required: [
      "amount",
      "payment_date",
      "payment_status",
      "booking_id",
    ],
    aliases: {
      payment_id: ["paymentId", "id"],
      payment_date: ["paymentDate"],
      payment_method: ["paymentMethod"],
      payment_status: ["paymentStatus"],
      booking_id: ["bookingId"],
      total_amount: ["totalAmount"],
      payment_reference_code: ["paymentReferenceCode"],
      processed_at: ["processedAt"],
    },
  },
  {
    routes: ["rooms"],
    table: "rooms",
    primaryKeys: ["room_id"],
    autoId: true,
    fields: [
      "room_id",
      "hotel_id",
      "room_type",
      "capacity",
      "beds",
      "price_per_night",
      "availability_status",
      "booking_id",
    ],
    required: [
      "hotel_id",
      "room_type",
      "capacity",
      "beds",
      "price_per_night",
      "availability_status",
    ],
    aliases: {
      room_id: ["roomId", "id"],
      hotel_id: ["hotelId"],
      room_type: ["roomType"],
      price_per_night: ["pricePerNight"],
      availability_status: ["availabilityStatus"],
      booking_id: ["bookingId"],
    },
  },
  {
    routes: ["services"],
    table: "services",
    primaryKeys: ["service_id"],
    autoId: true,
    fields: [
      "service_id",
      "service_name",
      "service_description",
      "service_price",
      "is_premium",
    ],
    required: ["service_name"],
    aliases: {
      service_id: ["serviceId", "id"],
      service_name: ["serviceName", "name"],
      service_description: ["serviceDescription", "description"],
      service_price: ["servicePrice", "price"],
      is_premium: ["isPremium"],
    },
  },
  {
    routes: ["hotel-services", "service-hotel"],
    table: "service_hotel",
    primaryKeys: ["hotel_id", "service_id"],
    autoId: false,
    fields: ["hotel_id", "service_id"],
    required: ["hotel_id", "service_id"],
    aliases: {
      hotel_id: ["hotelId"],
      service_id: ["serviceId"],
    },
  },
  {
    routes: ["reserved-rooms", "reserved-in"],
    table: "reserved_in",
    primaryKeys: ["booking_id", "room_id", "hotel_id"],
    autoId: false,
    fields: ["booking_id", "room_id", "hotel_id"],
    required: ["booking_id", "room_id", "hotel_id"],
    aliases: {
      booking_id: ["bookingId"],
      room_id: ["roomId"],
      hotel_id: ["hotelId"],
    },
  },
];

function normalizeBoolean(value) {
  if (value === true || value === false) return value;

  if (typeof value === "string") {
    const lowerValue = value.toLowerCase().trim();

    if (
      lowerValue === "true" ||
      lowerValue === "yes" ||
      lowerValue === "active" ||
      lowerValue === "verified" ||
      lowerValue === "premium"
    ) {
      return true;
    }

    if (
      lowerValue === "false" ||
      lowerValue === "no" ||
      lowerValue === "inactive" ||
      lowerValue === "unverified" ||
      lowerValue === "not premium"
    ) {
      return false;
    }
  }

  return Boolean(value);
}

function normalizeValue(field, value) {
  if (value === "") return null;

  const booleanFields = [
    "phone_verified",
    "is_active",
    "is_cancelled",
    "is_premium",
  ];

  if (booleanFields.includes(field)) {
    return normalizeBoolean(value);
  }

  return value;
}

function getBodyValue(body, config, field) {
  const possibleNames = [field, ...(config.aliases[field] || [])];

  for (const name of possibleNames) {
    if (body[name] !== undefined) {
      return normalizeValue(field, body[name]);
    }
  }

  return undefined;
}

function buildDataFromBody(body, config) {
  const data = {};

  for (const field of config.fields) {
    const value = getBodyValue(body, config, field);

    if (value !== undefined) {
      data[field] = value;
    }
  }

  return data;
}

function validateRequired(data, config) {
  for (const field of config.required) {
    if (
      data[field] === undefined ||
      data[field] === null ||
      data[field] === ""
    ) {
      return field;
    }
  }

  return null;
}

function getParamPath(config) {
  return config.primaryKeys.map((key) => `:${key}`).join("/");
}

function getWhereClause(config, startIndex = 1) {
  const parts = config.primaryKeys.map((key, index) => {
    return `${key} = $${startIndex + index}`;
  });

  return parts.join(" AND ");
}

function getPrimaryKeyValues(req, config) {
  return config.primaryKeys.map((key) => req.params[key]);
}

function sendError(res, error, message = "Server error") {
  const friendlyMessage =
    error.code === "23505"
      ? "This record already exists."
      : error.code === "23503"
      ? "This record is connected to another table or references a missing record."
      : error.message || message;

  res.status(500).json({
    error: friendlyMessage,
    detail: error.detail || null,
    code: error.code || null,
  });
}

async function updateServiceHotelLink(req, res) {
  try {
    const oldHotelId = req.params.hotel_id;
    const oldServiceId = req.params.service_id;

    const newHotelId = req.body.hotelId ?? req.body.hotel_id ?? null;
    const newServiceId = req.body.serviceId ?? req.body.service_id ?? null;

    if (!newHotelId || !newServiceId) {
      return res.status(400).json({
        error: "Please choose an existing hotel and an existing service.",
      });
    }

    const duplicateResult = await pool.query(
      `
      SELECT 1
      FROM service_hotel
      WHERE hotel_id = $1
        AND service_id = $2
        AND NOT (hotel_id = $3 AND service_id = $4)
      `,
      [newHotelId, newServiceId, oldHotelId, oldServiceId]
    );

    if (duplicateResult.rows.length > 0) {
      return res.status(409).json({
        error: "This hotel already has the selected service.",
      });
    }

    const result = await pool.query(
      `
      UPDATE service_hotel
      SET hotel_id = $1,
          service_id = $2
      WHERE hotel_id = $3
        AND service_id = $4
      RETURNING hotel_id, service_id
      `,
      [newHotelId, newServiceId, oldHotelId, oldServiceId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "This hotel-service link was not found.",
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error("Error updating service_hotel:", error);
    sendError(res, error, "Could not update this hotel-service link.");
  }
}


async function updateReservedRoomLink(req, res) {
  try {
    const oldBookingId = req.params.booking_id;
    const oldRoomId = req.params.room_id;
    const oldHotelId = req.params.hotel_id;

    const newBookingId = req.body.bookingId ?? req.body.booking_id ?? null;
    const newRoomId = req.body.roomId ?? req.body.room_id ?? null;
    const newHotelId = req.body.hotelId ?? req.body.hotel_id ?? null;

    if (!newBookingId || !newRoomId || !newHotelId) {
      return res.status(400).json({
        error: "Please choose an existing booking and an existing room.",
      });
    }

    const duplicateResult = await pool.query(
      `
      SELECT 1
      FROM reserved_in
      WHERE booking_id = $1
        AND room_id = $2
        AND hotel_id = $3
        AND NOT (booking_id = $4 AND room_id = $5 AND hotel_id = $6)
      `,
      [newBookingId, newRoomId, newHotelId, oldBookingId, oldRoomId, oldHotelId]
    );

    if (duplicateResult.rows.length > 0) {
      return res.status(409).json({
        error: "This booking is already linked to the selected room.",
      });
    }

    const result = await pool.query(
      `
      UPDATE reserved_in
      SET booking_id = $1,
          room_id = $2,
          hotel_id = $3
      WHERE booking_id = $4
        AND room_id = $5
        AND hotel_id = $6
      RETURNING booking_id, room_id, hotel_id
      `,
      [newBookingId, newRoomId, newHotelId, oldBookingId, oldRoomId, oldHotelId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "This reserved-room link was not found.",
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error("Error updating reserved_in:", error);
    sendError(res, error, "Could not update this reserved-room link.");
  }
}

function registerCrudRoutes(config) {
  for (const route of config.routes) {
    const baseRoute = `/api/${route}`;
    const paramPath = getParamPath(config);

    app.get(baseRoute, async (req, res) => {
      try {
        const result = await pool.query(`
          SELECT ${config.fields.join(", ")}
          FROM ${config.table}
          ORDER BY ${config.primaryKeys.join(", ")}
        `);

        res.json(result.rows);
      } catch (error) {
        console.error(`Error loading ${config.table}:`, error);
        sendError(res, error);
      }
    });

    app.post(baseRoute, async (req, res) => {
      try {
        const data = buildDataFromBody(req.body, config);

        if (config.autoId) {
          const idField = config.primaryKeys[0];

          const idResult = await pool.query(`
            SELECT COALESCE(MAX(${idField}), 0) + 1 AS new_id
            FROM ${config.table}
          `);

          data[idField] = idResult.rows[0].new_id;
        }

        const missingField = validateRequired(data, config);

        if (missingField) {
          return res.status(400).json({
            error: `Missing required field: ${missingField}`,
          });
        }

        const insertFields = config.fields.filter(
          (field) => data[field] !== undefined
        );

        const placeholders = insertFields.map((_, index) => `$${index + 1}`);
        const values = insertFields.map((field) => data[field]);

        const result = await pool.query(
          `
          INSERT INTO ${config.table} (${insertFields.join(", ")})
          VALUES (${placeholders.join(", ")})
          RETURNING *
          `,
          values
        );

        res.status(201).json(result.rows[0]);
      } catch (error) {
        console.error(`Error adding ${config.table}:`, error);
        sendError(res, error);
      }
    });

    app.put(`${baseRoute}/${paramPath}`, async (req, res) => {
      if (config.table === "service_hotel") {
        return updateServiceHotelLink(req, res);
      }

      if (config.table === "reserved_in") {
        return updateReservedRoomLink(req, res);
      }

      try {
        const data = buildDataFromBody(req.body, config);

        const updateFields = config.fields.filter(
          (field) =>
            !config.primaryKeys.includes(field) &&
            data[field] !== undefined
        );

        if (updateFields.length === 0) {
          return res.status(400).json({
            error: "No fields were sent for update",
          });
        }

        const fieldsToUpdate = [...updateFields];

        if (
          config.table === "bookings" &&
          !fieldsToUpdate.includes("last_modified_at")
        ) {
          fieldsToUpdate.push("last_modified_at");
          data.last_modified_at = new Date();
        }

        const setClause = fieldsToUpdate
          .map((field, index) => `${field} = $${index + 1}`)
          .join(", ");

        const updateValues = fieldsToUpdate.map((field) => data[field]);
        const pkValues = getPrimaryKeyValues(req, config);

        const whereClause = getWhereClause(config, updateValues.length + 1);

        const result = await pool.query(
          `
          UPDATE ${config.table}
          SET ${setClause}
          WHERE ${whereClause}
          RETURNING *
          `,
          [...updateValues, ...pkValues]
        );

        if (result.rows.length === 0) {
          return res.status(404).json({
            error: `${config.table} record not found`,
          });
        }

        res.json(result.rows[0]);
      } catch (error) {
        console.error(`Error updating ${config.table}:`, error);
        sendError(res, error);
      }
    });

    app.delete(`${baseRoute}/${paramPath}`, async (req, res) => {
      try {
        const pkValues = getPrimaryKeyValues(req, config);
        const whereClause = getWhereClause(config, 1);

        const result = await pool.query(
          `
          DELETE FROM ${config.table}
          WHERE ${whereClause}
          RETURNING *
          `,
          pkValues
        );

        if (result.rows.length === 0) {
          return res.status(404).json({
            error: `${config.table} record not found`,
          });
        }

        res.json({
          message: `${config.table} record deleted successfully`,
          deletedRecord: result.rows[0],
        });
      } catch (error) {
        console.error(`Error deleting ${config.table}:`, error);
        sendError(res, error);
      }
    });
  }
}

for (const config of tableConfigs) {
  registerCrudRoutes(config);
}

// Views - קריאה בלבד
app.get("/api/views/travel-agency", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT *
      FROM travel_agency_view
    `);

    res.json(result.rows);
  } catch (error) {
    console.error("Error loading travel_agency_view:", error);
    sendError(res, error);
  }
});

app.get("/api/views/hotel-department", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT *
      FROM hotel_department_view
    `);

    res.json(result.rows);
  } catch (error) {
    console.error("Error loading hotel_department_view:", error);
    sendError(res, error);
  }
});

app.get("/api/views/hotel-services", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT *
      FROM hotel_services_view
    `);

    res.json(result.rows);
  } catch (error) {
    console.error("Error loading hotel_services_view:", error);
    sendError(res, error);
  }
});

// Reports & Actions - Stage 5
// The GUI does not accept manual SQL from the user.
// Each button runs one prepared project action from Stage 2 / Stage 4.

function pickParam(params, names, fallback = null) {
  if (!params || typeof params !== "object") return fallback;

  for (const name of names) {
    if (params[name] !== undefined && params[name] !== null && params[name] !== "") {
      return params[name];
    }
  }

  return fallback;
}

async function findHotelWithAvailableRooms(startDate, endDate) {
  const candidates = await pool.query(`
    SELECT
      h.hotel_id,
      h.hotel_name,
      COUNT(r.room_id) AS rooms_count
    FROM hotels h
    JOIN rooms r ON r.hotel_id = h.hotel_id
    GROUP BY h.hotel_id, h.hotel_name
    ORDER BY CASE WHEN LOWER(h.hotel_name) = LOWER('Skyline Plaza') THEN 0 ELSE 1 END,
             rooms_count DESC,
             h.hotel_name,
             h.hotel_id
    LIMIT 30
  `);

  for (const hotel of candidates.rows) {
    const client = await pool.connect();

    try {
      await client.query("BEGIN");
      await client.query(
        "SELECT Check_Available_Rooms_For_Date($1::INT, $2::DATE, $3::DATE)",
        [hotel.hotel_id, startDate, endDate]
      );

      const roomsResult = await client.query("FETCH ALL FROM rooms_avail_cursor");
      await client.query("COMMIT");

      if (roomsResult.rows.length > 0) {
        return {
          hotel,
          roomsResult,
        };
      }
    } catch (error) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Rollback failed while searching for default hotel:", rollbackError);
      }
    } finally {
      client.release();
    }
  }

  return null;
}


function parsePositiveInteger(value) {
  if (value === null || value === undefined || value === '') return null;
  const text = String(value).trim();
  return /^\d+$/.test(text) ? Number(text) : null;
}

async function runCheckAvailableRoomsFunction(params = {}) {
  const requestedHotelId = parsePositiveInteger(pickParam(params, ["hotelId", "hotel_id"], null));
  const requestedHotelName = String(pickParam(params, ["hotelName", "hotel_name"], "")).trim();
  const startDate = pickParam(params, ["startDate", "start_date"], "2026-09-15");
  const endDate = pickParam(params, ["endDate", "end_date"], "2026-09-22");

  if (!startDate || !endDate) {
    return {
      rows: [],
      rowCount: 0,
      message: "Start date and end date are required.",
    };
  }

  if (String(startDate) >= String(endDate)) {
    return {
      rows: [],
      rowCount: 0,
      message: "End date must be after start date.",
    };
  }

  let hotelResult;
  let autoSelected = false;

  if (requestedHotelName) {
    hotelResult = await pool.query(
      `
      SELECT h.hotel_id, h.hotel_name
      FROM hotels h
      JOIN rooms r ON r.hotel_id = h.hotel_id
      WHERE LOWER(h.hotel_name) = LOWER($1)
      GROUP BY h.hotel_id, h.hotel_name
      ORDER BY COUNT(r.room_id) DESC, h.hotel_id
      LIMIT 1
      `,
      [requestedHotelName]
    );
  }

  if ((!hotelResult || hotelResult.rows.length === 0) && requestedHotelId) {
    hotelResult = await pool.query(
      `
      SELECT h.hotel_id, h.hotel_name
      FROM hotels h
      JOIN rooms r ON r.hotel_id = h.hotel_id
      WHERE h.hotel_id = $1
      GROUP BY h.hotel_id, h.hotel_name
      LIMIT 1
      `,
      [requestedHotelId]
    );
  }

  if (!hotelResult || hotelResult.rows.length === 0) {
    const autoResult = await findHotelWithAvailableRooms(startDate, endDate);

    if (autoResult) {
      const rows = autoResult.roomsResult.rows.map((row) => ({
        hotel_name: autoResult.hotel.hotel_name,
        ...row,
      }));

      return {
        rows,
        rowCount: rows.length,
        message: `Default hotel selected: ${autoResult.hotel.hotel_name}. Dates: ${startDate} to ${endDate}.`,
      };
    }

    autoSelected = true;
    hotelResult = await pool.query(`
      SELECT h.hotel_id, h.hotel_name
      FROM hotels h
      JOIN rooms r ON r.hotel_id = h.hotel_id
      GROUP BY h.hotel_id, h.hotel_name
      ORDER BY CASE WHEN LOWER(h.hotel_name) = LOWER('Skyline Plaza') THEN 0 ELSE 1 END,
               COUNT(r.room_id) DESC,
               h.hotel_name,
               h.hotel_id
      LIMIT 1
    `);
  }

  if (!hotelResult || hotelResult.rows.length === 0) {
    return {
      rows: [],
      rowCount: 0,
      message: "No matching hotel with rooms was found.",
    };
  }

  const hotelId = hotelResult.rows[0].hotel_id;
  const hotelName = hotelResult.rows[0].hotel_name;
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    await client.query(
      "SELECT Check_Available_Rooms_For_Date($1::INT, $2::DATE, $3::DATE)",
      [hotelId, startDate, endDate]
    );

    const roomsResult = await client.query("FETCH ALL FROM rooms_avail_cursor");
    await client.query("COMMIT");

    const rows = roomsResult.rows.map((row) => ({
      hotel_name: row.hotel_name || hotelName,
      ...row,
    }));

    return {
      rows,
      rowCount: rows.length,
      message: `${autoSelected ? "Default hotel selected" : "Available rooms checked"}: ${hotelName}. Dates: ${startDate} to ${endDate}.`,
    };
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error("Rollback failed after room availability check:", rollbackError);
    }
    throw error;
  } finally {
    client.release();
  }
}

async function runUpdateBookingStatusProcedure() {
  // GUI-safe version of the Stage 4 booking-status workflow.
  // It recalculates only the statuses that exist in the app screens:
  // Confirmed, Pending, Cancelled.
  // Cancelled bookings are preserved and are never changed back automatically.
  const beforeResult = await pool.query(`
    SELECT
      CASE
        WHEN LOWER(COALESCE(status, '')) = 'cancelled' THEN 'Cancelled'
        WHEN LOWER(COALESCE(status, '')) = 'confirmed' THEN 'Confirmed'
        ELSE 'Pending'
      END AS booking_status,
      COUNT(*) AS before_total
    FROM bookings
    GROUP BY
      CASE
        WHEN LOWER(COALESCE(status, '')) = 'cancelled' THEN 'Cancelled'
        WHEN LOWER(COALESCE(status, '')) = 'confirmed' THEN 'Confirmed'
        ELSE 'Pending'
      END
  `);

  const updateResult = await pool.query(`
    WITH payment_totals AS (
      SELECT
        b.booking_id,
        b.status AS old_status,
        b.entry_date,
        b.end_date,
        COALESCE(b.travelers_count, 0) AS travelers_count,
        COALESCE(vp.price_per_person, 0) AS package_price,
        COALESCE(SUM(
          CASE
            WHEN LOWER(COALESCE(p.payment_status, '')) IN ('paid', 'completed')
            THEN COALESCE(p.amount, 0)
            ELSE 0
          END
        ), 0) AS total_paid
      FROM bookings b
      LEFT JOIN vacationpackages vp ON vp.package_id = b.package_id
      LEFT JOIN payments p ON p.booking_id = b.booking_id
      GROUP BY b.booking_id, b.status, b.entry_date, b.end_date, b.travelers_count, vp.price_per_person
    ), wanted_status AS (
      SELECT
        booking_id,
        CASE
          WHEN LOWER(COALESCE(old_status, '')) = 'cancelled' THEN 'Cancelled'
          WHEN entry_date IS NOT NULL
               AND end_date IS NOT NULL
               AND package_price > 0
               AND travelers_count > 0
               AND total_paid >= package_price * travelers_count
            THEN 'Confirmed'
          ELSE 'Pending'
        END AS new_status
      FROM payment_totals
    )
    UPDATE bookings b
    SET status = wanted_status.new_status
    FROM wanted_status
    WHERE b.booking_id = wanted_status.booking_id
      AND COALESCE(b.status, '') IS DISTINCT FROM wanted_status.new_status
    RETURNING b.booking_id, b.status
  `);

  const afterResult = await pool.query(`
    SELECT
      CASE
        WHEN LOWER(COALESCE(status, '')) = 'cancelled' THEN 'Cancelled'
        WHEN LOWER(COALESCE(status, '')) = 'confirmed' THEN 'Confirmed'
        ELSE 'Pending'
      END AS booking_status,
      COUNT(*) AS current_total
    FROM bookings
    GROUP BY
      CASE
        WHEN LOWER(COALESCE(status, '')) = 'cancelled' THEN 'Cancelled'
        WHEN LOWER(COALESCE(status, '')) = 'confirmed' THEN 'Confirmed'
        ELSE 'Pending'
      END
  `);

  const beforeMap = new Map(beforeResult.rows.map((row) => [row.booking_status, Number(row.before_total)]));
  const afterMap = new Map(afterResult.rows.map((row) => [row.booking_status, Number(row.current_total)]));

  const rows = ['Confirmed', 'Pending', 'Cancelled'].map((status) => {
    const beforeTotal = beforeMap.get(status) || 0;
    const currentTotal = afterMap.get(status) || 0;

    return {
      booking_status: status,
      before_total: beforeTotal,
      current_total: currentTotal,
      change: currentTotal - beforeTotal,
    };
  });

  return {
    rows,
    rowCount: rows.length,
    message: `Booking statuses recalculated successfully. ${updateResult.rowCount} bookings changed. Cancelled bookings stayed cancelled.`,
  };
}

async function runCreateVacationPackageProcedure() {
  const baseResult = await pool.query(`
    SELECT
      d.destination_id,
      h.hotel_id
    FROM destinations d
    LEFT JOIN hotels h ON h.destination_id = d.destination_id
    ORDER BY d.destination_id, h.hotel_id
    LIMIT 1
  `);

  if (baseResult.rows.length === 0) {
    return {
      rows: [],
      rowCount: 0,
      message: "No destination exists in the database, so the package procedure cannot run.",
    };
  }

  const destinationId = baseResult.rows[0].destination_id;
  const hotelId = baseResult.rows[0].hotel_id || null;
  const packageName = `GUI Package ${Date.now()}`;
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    await client.query(
      `
      CALL Create_New_Vacation_Package(
        $1::VARCHAR,
        $2::INT,
        $3::DATE,
        $4::DATE,
        $5::NUMERIC,
        NULL,
        $6::INT,
        NULL
      )
      `,
      [packageName, destinationId, "2026-09-15", "2026-09-22", 3500.00, hotelId]
    );

    const createdResult = await client.query(
      `
      SELECT
        vp.package_name,
        d.city AS destination_city,
        d.country AS destination_country,
        vp.start_date,
        vp.end_date,
        vp.price_per_person,
        h.hotel_name
      FROM vacationpackages vp
      LEFT JOIN destinations d ON vp.destination_id = d.destination_id
      LEFT JOIN hotels h ON vp.hotel_id = h.hotel_id
      WHERE vp.package_name = $1
      ORDER BY vp.package_id DESC
      LIMIT 1
      `,
      [packageName]
    );

    await client.query("COMMIT");

    return {
      rows: createdResult.rows,
      rowCount: createdResult.rowCount,
      message: "A new vacation package was created.",
    };
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error("Rollback failed after package creation:", rollbackError);
    }
    throw error;
  } finally {
    client.release();
  }
}

async function runMainProgramAgentPerformance() {
  // Same Stage 4 Main Program 1 workflow:
  // 1) CALL Update_Booking_Status()
  // 2) Use Calculate_Agent_Revenue for all agents so the GUI can paginate the full result.
  await pool.query("CALL Update_Booking_Status()");

  const result = await pool.query(`
    SELECT
      a.first_name || ' ' || a.last_name AS agent_name,
      a.email AS agent_email,
      Calculate_Agent_Revenue(a.agent_id) AS total_revenue,
      CASE
        WHEN Calculate_Agent_Revenue(a.agent_id) >= 50000 THEN 'Excellent'
        WHEN Calculate_Agent_Revenue(a.agent_id) >= 20000 THEN 'Very Good'
        ELSE 'Standard'
      END AS performance_rating
    FROM agents a
    ORDER BY a.agent_id
  `);

  return {
    rows: result.rows,
    rowCount: result.rowCount,
    message: "Agent performance workflow completed for all agents. Use the table pages to browse the full result.",
  };
}

async function runMainProgramHotelWizard(params = {}) {
  // Same Stage 4 Main Program 2 workflow:
  // 1) Create a vacation package
  // 2) Check available rooms by ref cursor
  const packageOutput = await runCreateVacationPackageProcedure();
  const roomsOutput = await runCheckAvailableRoomsFunction(params);

  const createdPackage = packageOutput.rows && packageOutput.rows.length > 0 ? packageOutput.rows[0] : {};

  const packageSummary = {
    workflow_part: "Created Vacation Package",
    package_name: createdPackage.package_name || "Created package",
    destination: [createdPackage.destination_city, createdPackage.destination_country].filter(Boolean).join(", ") || "Not filled",
    hotel_name: createdPackage.hotel_name || "Not filled",
    start_date: createdPackage.start_date || "Not filled",
    end_date: createdPackage.end_date || "Not filled",
    price_per_person: createdPackage.price_per_person || "Not filled",
  };

  const roomRows = roomsOutput.rows.map((room) => ({
    workflow_part: "Available Room",
    package_name: createdPackage.package_name || "Created package",
    destination: [createdPackage.destination_city, createdPackage.destination_country].filter(Boolean).join(", ") || "Not filled",
    hotel_name: room.hotel_name || createdPackage.hotel_name || "Not filled",
    room_type: room.room_type || "Not filled",
    capacity: room.capacity ?? "Not filled",
    beds: room.beds ?? "Not filled",
    price_per_night: room.price_per_night ?? "Not filled",
    availability_status: room.availability_status || "Available",
  }));

  const rows = [packageSummary, ...roomRows];

  return {
    rows,
    rowCount: rows.length,
    message: `Hotel wizard completed. Package was created and rooms were checked. ${roomsOutput.message || ""}`.trim(),
  };
}

const reportActions = {
  "query-hotels-above-destination-average": {
    title: "Hotels Above Destination Average",
    type: "Query",
    description: "Lists hotels priced above the average hotel price in their own destination, with city, country and destination average.",
    sql: `
      SELECT
        h.hotel_name,
        d.city AS destination_city,
        d.country AS destination_country,
        h.price_per_night,
        ROUND((
          SELECT AVG(price_per_night)
          FROM HOTELS h2
          WHERE h2.destination_id = h.destination_id
        ), 2) AS destination_average_price
      FROM HOTELS h
      JOIN DESTINATIONS d ON h.destination_id = d.destination_id
      WHERE h.price_per_night > (
          SELECT AVG(price_per_night) FROM HOTELS h2 WHERE h2.destination_id = h.destination_id
      )
      ORDER BY d.city, h.price_per_night DESC
    `,
  },

  "query-monthly-revenue": {
    title: "Monthly Revenue Summary",
    type: "Query",
    description: "Summarizes payment activity by year and month.",
    sql: `
      SELECT
          EXTRACT(YEAR FROM payment_date) as Year,
          EXTRACT(MONTH FROM payment_date) as Month,
          COUNT(payment_id) as total_transactions,
          SUM(amount) as monthly_revenue
      FROM PAYMENTS
      GROUP BY EXTRACT(YEAR FROM payment_date), EXTRACT(MONTH FROM payment_date)
      ORDER BY Year DESC, Month DESC
    `,
  },

  "function-calculate-agent-revenue": {
    title: "Calculate Agent Revenue",
    type: "Function",
    description: "Calculates each agent's revenue from related bookings and payments.",
    sql: `
      SELECT
        a.first_name || ' ' || a.last_name AS agent_name,
        a.email AS agent_email,
        Calculate_Agent_Revenue(a.agent_id) AS calculated_revenue
      FROM agents a
      ORDER BY calculated_revenue DESC NULLS LAST, agent_name
      LIMIT 50
    `,
  },

  "function-check-available-rooms": {
    title: "Check Available Rooms For Date",
    type: "Function",
    description: "Checks available rooms for a selected hotel and travel dates.",
    customRun: runCheckAvailableRoomsFunction,
  },

  "procedure-update-booking-status": {
    title: "Update Booking Status",
    type: "Procedure",
    description: "Updates booking statuses according to actual payment totals.",
    customRun: runUpdateBookingStatusProcedure,
  },

  "procedure-create-vacation-package": {
    title: "Create New Vacation Package",
    type: "Procedure",
    description: "Creates a new vacation package after validation and price calculation.",
    customRun: runCreateVacationPackageProcedure,
  },

  "main-agent-performance-program": {
    title: "Main Program: Agent Performance",
    type: "Main Program",
    description: "Updates booking statuses and displays agent performance for all agents.",
    customRun: runMainProgramAgentPerformance,
  },

  "main-hotel-wizard-program": {
    title: "Main Program: Hotel Wizard",
    type: "Main Program",
    description: "Creates a package and checks available rooms for the selected or default hotel.",
    customRun: runMainProgramHotelWizard,
  },

  // Backward-compatible IDs from earlier Reports screens.
  "hotels-above-average": {
    title: "Hotels Above Destination Average",
    type: "Query",
    description: "Lists hotels priced above the average hotel price in their own destination, with city, country and destination average.",
    sql: `
      SELECT
        h.hotel_name,
        d.city AS destination_city,
        d.country AS destination_country,
        h.price_per_night,
        ROUND((
          SELECT AVG(price_per_night)
          FROM HOTELS h2
          WHERE h2.destination_id = h.destination_id
        ), 2) AS destination_average_price
      FROM HOTELS h
      JOIN DESTINATIONS d ON h.destination_id = d.destination_id
      WHERE h.price_per_night > (
          SELECT AVG(price_per_night) FROM HOTELS h2 WHERE h2.destination_id = h.destination_id
      )
      ORDER BY d.city, h.price_per_night DESC
    `,
  },

  "monthly-revenue": {
    title: "Monthly Revenue Summary",
    type: "Query",
    description: "Summarizes payment activity by year and month.",
    sql: `
      SELECT
          EXTRACT(YEAR FROM payment_date) as Year,
          EXTRACT(MONTH FROM payment_date) as Month,
          COUNT(payment_id) as total_transactions,
          SUM(amount) as monthly_revenue
      FROM PAYMENTS
      GROUP BY EXTRACT(YEAR FROM payment_date), EXTRACT(MONTH FROM payment_date)
      ORDER BY Year DESC, Month DESC
    `,
  },

  "calculate-agent-revenue": {
    title: "Calculate Agent Revenue",
    type: "Function",
    description: "Calculates each agent's revenue from related bookings and payments.",
    sql: `
      SELECT
        a.first_name || ' ' || a.last_name AS agent_name,
        a.email AS agent_email,
        Calculate_Agent_Revenue(a.agent_id) AS calculated_revenue
      FROM agents a
      ORDER BY calculated_revenue DESC NULLS LAST, agent_name
      LIMIT 50
    `,
  },

  "check-available-rooms": {
    title: "Check Available Rooms For Date",
    type: "Function",
    description: "Checks available rooms for a selected hotel and travel dates.",
    customRun: runCheckAvailableRoomsFunction,
  },

  "update-booking-status": {
    title: "Update Booking Status",
    type: "Procedure",
    description: "Updates booking statuses according to actual payment totals.",
    customRun: runUpdateBookingStatusProcedure,
  },

  "create-vacation-package": {
    title: "Create New Vacation Package",
    type: "Procedure",
    description: "Creates a new vacation package after validation and price calculation.",
    customRun: runCreateVacationPackageProcedure,
  },
};

app.get("/api/reports/actions", (req, res) => {
  const actions = Object.entries(reportActions).map(([id, action]) => ({
    id,
    title: action.title,
    type: action.type,
    description: action.description,
  }));

  res.json(actions);
});

app.get("/api/reports/hotel-options", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        h.hotel_id,
        h.hotel_name,
        COUNT(r.room_id) AS rooms_count
      FROM hotels h
      LEFT JOIN rooms r ON r.hotel_id = h.hotel_id
      GROUP BY h.hotel_id, h.hotel_name
      ORDER BY COUNT(r.room_id) DESC, h.hotel_name, h.hotel_id
      LIMIT 250
    `);

    res.json(result.rows);
  } catch (error) {
    console.error("Error loading report hotel options:", error);
    sendError(res, error);
  }
});

app.post("/api/reports/run", async (req, res) => {
  try {
    const { actionId, params } = req.body;

    if (!actionId || !reportActions[actionId]) {
      return res.status(400).json({
        error: "Unknown report action.",
      });
    }

    const action = reportActions[actionId];
    let output;

    if (typeof action.customRun === "function") {
      output = await action.customRun(params || {});
    } else {
      const result = await pool.query(action.sql);

      output = {
        rows: result.rows,
        rowCount: result.rowCount,
        message: "Results loaded successfully.",
      };
    }

    res.json({
      actionId,
      title: action.title,
      type: action.type,
      description: action.description,
      message: output.message || null,
      rows: output.rows || [],
      rowCount: output.rowCount || 0,
    });
  } catch (error) {
    console.error("Error running report action:", error);

    res.status(500).json({
      error: error.message,
      detail: error.detail || null,
      code: error.code || null,
    });
  }
});

const port = process.env.SERVER_PORT || 5000;

app.listen(port, () => {
  console.log(`Backend server is running on http://localhost:${port}`);
});