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
      "payment_method",
      "payment_status",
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
    required: ["service_name", "service_price"],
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

        const setClause = updateFields
          .map((field, index) => `${field} = $${index + 1}`)
          .join(", ");

        const updateValues = updateFields.map((field) => data[field]);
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

// Reports & Actions - שלב ה
const reportActions = {
  "bookings-roster": {
    title: "Bookings with Customer and Package Details",
    type: "query",
    sql: `
      SELECT
        b.booking_id,
        c.first_name || ' ' || c.last_name AS customer_name,
        c.email AS customer_email,
        vp.package_name,
        a.first_name || ' ' || a.last_name AS agent_name,
        b.status,
        b.travelers_count,
        b.booking_date,
        b.entry_date,
        b.end_date
      FROM bookings b
      LEFT JOIN customers c ON b.customer_id = c.customer_id
      LEFT JOIN vacationpackages vp ON b.package_id = vp.package_id
      LEFT JOIN agents a ON b.agent_id = a.agent_id
      ORDER BY b.booking_id
    `,
  },
  "hotels-above-average": {
    title: "Hotels Above Average Price",
    type: "query",
    sql: `
      SELECT
        h.hotel_name,
        d.country,
        d.city,
        h.rating,
        h.price_per_night,
        avg_table.average_price
      FROM hotels h
      LEFT JOIN destinations d ON h.destination_id = d.destination_id
      CROSS JOIN (
        SELECT AVG(price_per_night) AS average_price
        FROM hotels
      ) avg_table
      WHERE h.price_per_night > avg_table.average_price
      ORDER BY h.price_per_night DESC
    `,
  },
  "agent-commissions": {
    title: "Agent Commission Summary",
    type: "query",
    sql: `
      SELECT
        a.agent_id,
        a.first_name || ' ' || a.last_name AS agent_name,
        a.email,
        a.commission_rate,
        COUNT(b.booking_id) AS bookings_count,
        COALESCE(SUM(p.amount), 0) AS total_paid_amount,
        ROUND(COALESCE(SUM(p.amount), 0) * a.commission_rate / 100, 2) AS commission_amount
      FROM agents a
      LEFT JOIN bookings b ON a.agent_id = b.agent_id
      LEFT JOIN payments p ON b.payment_id = p.payment_id
      GROUP BY a.agent_id, a.first_name, a.last_name, a.email, a.commission_rate
      ORDER BY commission_amount DESC
    `,
  },
  "hotel-services-report": {
    title: "Hotel Connected Services",
    type: "query",
    sql: `
      SELECT
        h.hotel_name,
        s.service_name,
        s.service_price,
        s.is_premium
      FROM service_hotel sh
      JOIN hotels h ON sh.hotel_id = h.hotel_id
      JOIN services s ON sh.service_id = s.service_id
      ORDER BY h.hotel_name, s.service_name
    `,
  },
  "rooms-vacancy-report": {
    title: "Rooms Vacancy Report",
    type: "query",
    sql: `
      SELECT
        r.room_id,
        h.hotel_name,
        r.room_type,
        r.capacity,
        r.beds,
        r.price_per_night,
        r.availability_status
      FROM rooms r
      LEFT JOIN hotels h ON r.hotel_id = h.hotel_id
      ORDER BY h.hotel_name, r.room_id
    `,
  },
  "update-booking-status": {
    title: "Update Booking Status By Payment",
    type: "procedure",
    sql: `
      UPDATE bookings b
      SET status = 'Confirmed'
      WHERE b.payment_id IS NOT NULL
        AND LOWER(COALESCE(b.status, '')) <> 'confirmed'
      RETURNING
        b.booking_id,
        b.status,
        b.payment_id
    `,
  },
};

app.get("/api/reports/actions", (req, res) => {
  const actions = Object.entries(reportActions).map(([id, action]) => ({
    id,
    title: action.title,
    type: action.type,
  }));

  res.json(actions);
});

app.post("/api/reports/run", async (req, res) => {
  try {
    const { actionId } = req.body;

    if (!actionId || !reportActions[actionId]) {
      return res.status(400).json({
        error: "Unknown report action.",
      });
    }

    const action = reportActions[actionId];
    const result = await pool.query(action.sql);

    res.json({
      actionId,
      title: action.title,
      type: action.type,
      rows: result.rows,
      rowCount: result.rowCount,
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