// kg CO2e. Approximate starter values — verify + cite before relying on them.
export const FACTORS = {
  transport: { // per passenger-km
    petrol_car:    0.18,
    diesel_car:    0.17,
    scooter_bike:  0.09,
    auto_cng:      0.11,
    city_bus:      0.05,
    metro:         0.03,   // electric; reflects India grid
    local_train:   0.02,
    domestic_flight: 0.18,
    walk_cycle:    0.0,
  },
  food: { // per typical serving
    // atomic
    beef_serving:   9.0,
    mutton_serving: 3.6,
    chicken_serving: 1.0,
    fish_serving:   0.9,
    egg_each:       0.20,
    paneer_serving: 1.6,
    dal_serving:    0.25,
    rice_serving:   0.55,
    roti_each:      0.10,
    veg_serving:    0.20,
    milk_250ml:     0.35,
    // composite Indian dishes (rough; parser can also decompose instead)
    chicken_biryani: 1.3,
    veg_thali:       0.9,
    paneer_butter_masala: 1.4,
    dal_rice:        0.8,
    masala_dosa:     0.7,
  },
  electricity: { grid_kg_per_kWh: 0.71 }, // India avg; CEA ~0.71–0.82
  appliance_watts: { // for hour → kWh conversion
    ac_1_5ton: 1500,
    fan:       70,
    fridge:    150,
    geyser:    2000,
    led_bulb:  9,
    laptop:    65,
    tv:        100,
  },
} as const;
