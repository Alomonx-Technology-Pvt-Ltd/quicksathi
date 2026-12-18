import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/User.js";
import Category from "../models/Category.js";
import Service from "../models/Service.js";
import Booking from "../models/Booking.js";
import Provider from "../models/Provider.js";
import { assertSafeToSeed } from "./_guard.js";
import { ensureDefaultBanners } from "../routes/banners.js";
import { ensureDefaultCoupons } from "../routes/coupons.js";

// Parse admin emails from .env (comma-separated)
const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

const categoriesData = [
  {
    name: "Vehicle Rental",
    description: "Flexible vehicle rentals for every occasion — transparent pricing, well-maintained fleet, zero hidden charges.",
    vertical: "VEHICLE_RENTAL",
    type: "BOTH",
    imageUrl: "https://res.cloudinary.com/dtrhtdngp/image/upload/q_auto/f_auto/v1778413946/VehicleRental_eeacbd.png",
    secondaryImageUrl: "https://images.unsplash.com/photo-1511919884226-fd3cad34687c?q=80&w=2070&auto=format&fit=crop",
    iconUrl: "/icons/categories/car-rental.png",
    displayOrder: 1,
    active: true,
    subCategories: [
      {
        name: "Wedding Car Rental",
        description: "Decorated cars for weddings & special occasions with professional driver — 5 seater and 7 seater options.",
        vertical: "VEHICLE_RENTAL",
        type: "PRODUCT_ONLY",
        imageUrl: "https://images.unsplash.com/photo-1502877338535-766e1452684a?q=80&w=2072&auto=format&fit=crop",
        secondaryImageUrl: "https://images.unsplash.com/photo-1563720223185-11003d516935?q=80&w=2070&auto=format&fit=crop",
        displayOrder: 2,
        active: true
      },
      {
        name: "Daily Car Rental",
        description: "Reliable daily car rentals and airport transfers with verified drivers — Sedans and 7-seater SUVs.",
        vertical: "VEHICLE_RENTAL",
        type: "PRODUCT_ONLY",
        imageUrl: "https://res.cloudinary.com/bnmn9cbp/image/upload/v1790315770/TiptoBook/services/outstation-airport-cab.jpg",
        secondaryImageUrl: "https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?q=80&w=1200&auto=format&fit=crop",
        displayOrder: 1,
        active: true
      }
    ]
  },
  {
    name: "Wedding & Party Services",
    description: "Everything you need for the perfect wedding day — from photography and decor to catering and bridal styling.",
    vertical: "WEDDING",
    type: "BOTH",
    imageUrl: "https://images.unsplash.com/photo-1610173826608-bd1f53a52db1?q=80&w=2070&auto=format&fit=crop",
    secondaryImageUrl: "https://res.cloudinary.com/dtrhtdngp/image/upload/q_auto/f_auto/v1778413707/Wedding_Photo_flultf.png",
    iconUrl: "/icons/categories/wedding-events.png",
    displayOrder: 2,
    active: true,
    subCategories: [
      {
        name: "Photography",
        description: "Candid and artistic wedding photography services designed to capture every emotion.",
        vertical: "WEDDING",
        type: "SERVICE_ONLY",
        imageUrl: "https://res.cloudinary.com/dtrhtdngp/image/upload/q_auto/f_auto/v1778475579/Photography_2_rymouy.png",
        secondaryImageUrl: "https://res.cloudinary.com/dtrhtdngp/image/upload/q_auto/f_auto/v1778475580/Photograph_1_z2oxvb.png",
        displayOrder: 1,
        active: true
      },
      {
        name: "Decoration",
        description: "Elegant wedding decoration services featuring floral arrangements, stage setups, and customized themes.",
        vertical: "WEDDING",
        type: "SERVICE_ONLY",
        imageUrl: "https://res.cloudinary.com/dtrhtdngp/image/upload/q_auto/f_auto/v1778475580/Wedding_1_aensgu.png",
        secondaryImageUrl: "https://res.cloudinary.com/dtrhtdngp/image/upload/q_auto/f_auto/v1778475578/Party_1_lb5rhi.png",
        displayOrder: 2,
        active: true
      },
      {
        name: "Catering",
        description: "Premium wedding catering services offering rich multi-cuisine menus and live food counters.",
        vertical: "WEDDING",
        type: "SERVICE_ONLY",
        imageUrl: "https://res.cloudinary.com/dtrhtdngp/image/upload/q_auto/f_auto/v1778475582/Catering_1_v2p0sf.png",
        secondaryImageUrl: "https://res.cloudinary.com/dtrhtdngp/image/upload/q_auto/f_auto/v1778475582/Catering_2_kpv9z9.png",
        displayOrder: 3,
        active: true
      },
      {
        name: "Pandit for Puja & Occasions",
        description: "Certified Vedic Pandits & Acharyas for Vivah Sanskar, Griha Pravesh, Hawan, and sacred ceremonies across India.",
        vertical: "WEDDING",
        type: "SERVICE_ONLY",
        imageUrl: "https://images.unsplash.com/photo-1609358905581-e5381612486e?q=80&w=2070&auto=format&fit=crop",
        secondaryImageUrl: "https://images.unsplash.com/photo-1545232979-8bf68ee9b1af?q=80&w=2070&auto=format&fit=crop",
        displayOrder: 4,
        active: true
      }
    ]
  },
  {
    name: "House Help",
    description: "Professional and verified home helper services — maid, deep cleaning, cooking, and babysitting at your convenience.",
    vertical: "HOUSE_HELP",
    type: "BOTH",
    imageUrl: "https://images.unsplash.com/photo-1581578731548-c64695cc6952?q=80&w=2070&auto=format&fit=crop",
    secondaryImageUrl: "https://images.unsplash.com/photo-1556910103-1c02745aae4d?q=80&w=2070&auto=format&fit=crop",
    iconUrl: "/icons/categories/house-help.png",
    displayOrder: 3,
    active: true,
    subCategories: [
      {
        name: "Maid Service",
        description: "Daily or monthly home cleaning services with verified maids.",
        vertical: "HOUSE_HELP",
        type: "SERVICE_ONLY",
        imageUrl: "https://images.unsplash.com/photo-1581578731548-c64695cc6952?q=80&w=2070&auto=format&fit=crop",
        secondaryImageUrl: "https://images.unsplash.com/photo-1581578731548-c64695cc6952?q=80&w=2070&auto=format&fit=crop",
        displayOrder: 1,
        active: true
      },
      {
        name: "Cooking Service",
        description: "Experienced home cooks offering multi-cuisine healthy home-cooked meals.",
        vertical: "HOUSE_HELP",
        type: "SERVICE_ONLY",
        imageUrl: "https://images.unsplash.com/photo-1556910103-1c02745aae4d?q=80&w=2070&auto=format&fit=crop",
        secondaryImageUrl: "https://images.unsplash.com/photo-1556910103-1c02745aae4d?q=80&w=2070&auto=format&fit=crop",
        displayOrder: 2,
        active: true
      },
      {
        name: "Babysitting / Nanny",
        description: "Professional and caring child care services for toddlers and kids.",
        vertical: "HOUSE_HELP",
        type: "SERVICE_ONLY",
        imageUrl: "https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?q=80&w=2038&auto=format&fit=crop",
        secondaryImageUrl: "https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?q=80&w=2038&auto=format&fit=crop",
        displayOrder: 3,
        active: true
      },
      {
        name: "Elder Care / Patient Care",
        description: "Trained caregivers for assistance and support for elderly family members.",
        vertical: "HOUSE_HELP",
        type: "SERVICE_ONLY",
        imageUrl: "https://images.unsplash.com/photo-1576765608535-5f04d1e3f289?q=80&w=2018&auto=format&fit=crop",
        secondaryImageUrl: "https://images.unsplash.com/photo-1576765608535-5f04d1e3f289?q=80&w=2018&auto=format&fit=crop",
        displayOrder: 4,
        active: true
      }
    ]
  },
  {
    name: "House Services & Repair",
    description: "Reliable and affordable home repair professionals — plumbing, electrical, carpentry, and painting services at your doorstep.",
    vertical: "HOUSE_SERVICES",
    type: "BOTH",
    imageUrl: "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?q=80&w=2069&auto=format&fit=crop",
    secondaryImageUrl: "https://images.unsplash.com/photo-1558618666-fcd25c85f82e?q=80&w=2032&auto=format&fit=crop",
    iconUrl: "/icons/categories/home-repair.png",
    displayOrder: 4,
    active: true,
    subCategories: [
      {
        name: "Plumbing",
        description: "Expert plumbing services for leak repairs, pipe fitting, tap installation, and drainage solutions.",
        vertical: "HOUSE_SERVICES",
        type: "SERVICE_ONLY",
        imageUrl: "https://images.unsplash.com/photo-1585704032915-c3400ca199e7?q=80&w=2070&auto=format&fit=crop",
        secondaryImageUrl: "https://images.unsplash.com/photo-1585704032915-c3400ca199e7?q=80&w=2070&auto=format&fit=crop",
        displayOrder: 1,
        active: true
      },
      {
        name: "Electrician",
        description: "Certified electricians for wiring, switchboard repair, fan installation, and electrical safety checks.",
        vertical: "HOUSE_SERVICES",
        type: "SERVICE_ONLY",
        imageUrl: "https://images.unsplash.com/photo-1621905252507-b35492cc74b4?q=80&w=2069&auto=format&fit=crop",
        secondaryImageUrl: "https://images.unsplash.com/photo-1621905252507-b35492cc74b4?q=80&w=2069&auto=format&fit=crop",
        displayOrder: 2,
        active: true
      },
      {
        name: "Carpentry",
        description: "Skilled carpenters for furniture repair, door fitting, cabinet work, and custom woodwork.",
        vertical: "HOUSE_SERVICES",
        type: "SERVICE_ONLY",
        imageUrl: "https://images.unsplash.com/photo-1504148455328-c376907d081c?q=80&w=2057&auto=format&fit=crop",
        secondaryImageUrl: "https://images.unsplash.com/photo-1504148455328-c376907d081c?q=80&w=2057&auto=format&fit=crop",
        displayOrder: 3,
        active: true
      },
      {
        name: "CCTV & Security",
        description: "Comprehensive CCTV camera installation, smart locks, and security system maintenance for homes and businesses.",
        vertical: "HOUSE_SERVICES",
        type: "SERVICE_ONLY",
        imageUrl: "https://res.cloudinary.com/bnmn9cbp/image/upload/v1790315770/TiptoBook/services/cctv-main.jpg",
        secondaryImageUrl: "https://res.cloudinary.com/bnmn9cbp/image/upload/v1790315770/TiptoBook/services/cctv-main.jpg",
        displayOrder: 4,
        active: true
      },
      {
        name: "Painting & Waterproofing",
        description: "Full home painting, room-by-room painting, interior walls, exterior weatherproofing, and designer textures.",
        vertical: "HOUSE_SERVICES",
        type: "SERVICE_ONLY",
        imageUrl: "https://images.unsplash.com/photo-1589939705384-5185137a7f0f?q=80&w=2070&auto=format&fit=crop",
        secondaryImageUrl: "https://images.unsplash.com/photo-1562259929-b4e1fd3aef09?q=80&w=2036&auto=format&fit=crop",
        displayOrder: 5,
        active: true
      }
    ]
  },
  {
    name: "Home Salon & Beauty",
    description: "Professional salon, spa, and beauty grooming services at the comfort of your home.",
    vertical: "HOME_SALON",
    type: "SERVICE_ONLY",
    imageUrl: "https://images.unsplash.com/photo-1560066984-138dadb4c035?q=80&w=2070&auto=format&fit=crop",
    secondaryImageUrl: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?q=80&w=2070&auto=format&fit=crop",
    iconUrl: "/icons/categories/home-salon.png",
    displayOrder: 5,
    active: true,
    comingSoon: true,
    subCategories: [
      {
        name: "Hair Styling & Care",
        description: "Professional haircuts, hair coloring, keratin, smoothening, and scalp treatments.",
        vertical: "HOME_SALON",
        type: "SERVICE_ONLY",
        imageUrl: "https://images.unsplash.com/photo-1562322140-8baeececf3df?q=80&w=2069&auto=format&fit=crop",
        secondaryImageUrl: "https://images.unsplash.com/photo-1562322140-8baeececf3df?q=80&w=2069&auto=format&fit=crop",
        displayOrder: 1,
        active: true
      },
      {
        name: "Facial & Cleanup",
        description: "Rejuvenating facials, organic cleanups, skin brightening, and anti-aging care.",
        vertical: "HOME_SALON",
        type: "SERVICE_ONLY",
        imageUrl: "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?q=80&w=2070&auto=format&fit=crop",
        secondaryImageUrl: "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?q=80&w=2070&auto=format&fit=crop",
        displayOrder: 2,
        active: true
      },
      {
        name: "Bridal & Party Makeup",
        description: "HD & 3D Airbrush bridal makeup, party glam, saree draping, and hairstyle art.",
        vertical: "HOME_SALON",
        type: "SERVICE_ONLY",
        imageUrl: "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?q=80&w=2071&auto=format&fit=crop",
        secondaryImageUrl: "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?q=80&w=2071&auto=format&fit=crop",
        displayOrder: 3,
        active: true
      },
      {
        name: "Manicure & Pedicure",
        description: "Spa manicure, gel nail art, foot reflexology, and hygiene pedicure treatments.",
        vertical: "HOME_SALON",
        type: "SERVICE_ONLY",
        imageUrl: "https://images.unsplash.com/photo-1604654894610-df63bc536371?q=80&w=1974&auto=format&fit=crop",
        secondaryImageUrl: "https://images.unsplash.com/photo-1604654894610-df63bc536371?q=80&w=1974&auto=format&fit=crop",
        displayOrder: 4,
        active: true
      },
      {
        name: "Waxing & Threading",
        description: "RICA wax, full body waxing, pain-free threading, and body polishing.",
        vertical: "HOME_SALON",
        type: "SERVICE_ONLY",
        imageUrl: "https://images.unsplash.com/photo-1519415510236-718bdfcd89c8?q=80&w=2070&auto=format&fit=crop",
        secondaryImageUrl: "https://images.unsplash.com/photo-1519415510236-718bdfcd89c8?q=80&w=2070&auto=format&fit=crop",
        displayOrder: 5,
        active: true
      }
    ]
  },
  {
    name: "Home Tuition",
    description: "Experienced and verified tutors for school academics, competitive exams, languages, and online learning at your convenience.",
    vertical: "HOME_TUITION",
    type: "BOTH",
    imageUrl: "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?q=80&w=2070&auto=format&fit=crop",
    secondaryImageUrl: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=2070&auto=format&fit=crop",
    iconUrl: "/icons/categories/home-tuition.png",
    displayOrder: 6,
    active: true,
    subCategories: [
      {
        name: "School Tuition",
        description: "Personalized home tuition for Classes 1–12 across CBSE, ICSE, and State Boards with experienced tutors.",
        vertical: "HOME_TUITION",
        type: "SERVICE_ONLY",
        imageUrl: "https://images.unsplash.com/photo-1427504494785-3a9ca7044f45?q=80&w=2070&auto=format&fit=crop",
        secondaryImageUrl: "https://images.unsplash.com/photo-1427504494785-3a9ca7044f45?q=80&w=2070&auto=format&fit=crop",
        displayOrder: 1,
        active: true
      },
      {
        name: "Online Tuition",
        description: "Interactive online classes with expert tutors, flexible schedules, live doubt solving, and recorded sessions.",
        vertical: "HOME_TUITION",
        type: "SERVICE_ONLY",
        imageUrl: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=2070&auto=format&fit=crop",
        secondaryImageUrl: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=2070&auto=format&fit=crop",
        displayOrder: 2,
        active: true
      },
      {
        name: "Competitive Exam Coaching",
        description: "Expert coaching for JEE, NEET, MHT-CET, UPSC, SSC, Banking, and other competitive examinations.",
        vertical: "HOME_TUITION",
        type: "SERVICE_ONLY",
        imageUrl: "https://images.unsplash.com/photo-1506784983877-45594efa4cbe?q=80&w=2068&auto=format&fit=crop",
        secondaryImageUrl: "https://images.unsplash.com/photo-1506784983877-45594efa4cbe?q=80&w=2068&auto=format&fit=crop",
        displayOrder: 3,
        active: true
      },
      {
        name: "Language Classes",
        description: "Learn Spoken English, Hindi, Marathi, French, German, and other languages from certified trainers.",
        vertical: "HOME_TUITION",
        type: "SERVICE_ONLY",
        imageUrl: "https://images.unsplash.com/photo-1544717305-2782549b5136?q=80&w=1974&auto=format&fit=crop",
        secondaryImageUrl: "https://images.unsplash.com/photo-1544717305-2782549b5136?q=80&w=1974&auto=format&fit=crop",
        displayOrder: 4,
        active: true
      }
    ]
  },
  {
    name: "AC & Appliances",
    description: "Professional AC repair, servicing, gas refill, installation & uninstallation — trusted technicians at your doorstep.",
    vertical: "AC_APPLIANCES",
    type: "SERVICE_ONLY",
    imageUrl: "https://res.cloudinary.com/bnmn9cbp/image/upload/v1790330172/TiptoBook/services/ac-checkup.jpg",
    secondaryImageUrl: "https://res.cloudinary.com/bnmn9cbp/image/upload/v1790315768/TiptoBook/services/ac-annual-maintenance.jpg",
    iconUrl: "/icons/categories/ac-appliances.png",
    displayOrder: 7,
    active: true,
    subCategories: [
      {
        name: "Repair & Services",
        description: "AC check-up, lite service, foam jet deep cleaning — diagnose and fix cooling issues fast.",
        vertical: "AC_APPLIANCES",
        type: "SERVICE_ONLY",
        imageUrl: "https://res.cloudinary.com/bnmn9cbp/image/upload/v1790330172/TiptoBook/services/ac-checkup.jpg",
        secondaryImageUrl: "https://res.cloudinary.com/bnmn9cbp/image/upload/v1790330173/TiptoBook/services/foam-jet-ac-service.png",
        displayOrder: 1,
        active: true
      },
      {
        name: "Gas Refill",
        description: "AC gas refill and leak detection for instant cooling restoration.",
        vertical: "AC_APPLIANCES",
        type: "SERVICE_ONLY",
        imageUrl: "https://res.cloudinary.com/bnmn9cbp/image/upload/v1790330172/TiptoBook/services/ac-gas-refill.png",
        secondaryImageUrl: "https://res.cloudinary.com/bnmn9cbp/image/upload/v1790330172/TiptoBook/services/ac-gas-refill.png",
        displayOrder: 2,
        active: true
      },
      {
        name: "Install & Uninstall",
        description: "Safe AC installation and uninstallation with performance checks by certified technicians.",
        vertical: "AC_APPLIANCES",
        type: "SERVICE_ONLY",
        imageUrl: "https://res.cloudinary.com/bnmn9cbp/image/upload/v1790315766/TiptoBook/services/ac-installation.jpg",
        secondaryImageUrl: "https://res.cloudinary.com/bnmn9cbp/image/upload/v1790315767/TiptoBook/services/ac-uninstallation.jpg",
        displayOrder: 3,
        active: true
      },
      {
        name: "Saver Packs",
        description: "Annual maintenance contracts and combo service packs at discounted rates.",
        vertical: "AC_APPLIANCES",
        type: "SERVICE_ONLY",
        imageUrl: "https://res.cloudinary.com/bnmn9cbp/image/upload/v1790315768/TiptoBook/services/ac-annual-maintenance.jpg",
        secondaryImageUrl: "https://res.cloudinary.com/bnmn9cbp/image/upload/v1790315768/TiptoBook/services/ac-annual-maintenance.jpg",
        displayOrder: 4,
        active: true
      }
    ]
  },
  {
    name: "Painting",
    description: "Professional interior and exterior house painting, waterproofing, wall texture, and expert color consultation.",
    vertical: "PAINTING",
    type: "SERVICE_ONLY",
    imageUrl: "https://images.unsplash.com/photo-1589939705384-5185137a7f0f?q=80&w=2070&auto=format&fit=crop",
    secondaryImageUrl: "https://images.unsplash.com/photo-1562259929-b4e1fd3aef09?q=80&w=2036&auto=format&fit=crop",
    iconUrl: "/icons/categories/painting.png",
    displayOrder: 8,
    active: true,
    subCategories: [
      {
        name: "Full Home Painting",
        description: "Complete interior and exterior house painting with premium paints, dustless sanding, and 1-year warranty.",
        vertical: "PAINTING",
        type: "SERVICE_ONLY",
        imageUrl: "https://images.unsplash.com/photo-1589939705384-5185137a7f0f?q=80&w=2070&auto=format&fit=crop",
        secondaryImageUrl: "https://images.unsplash.com/photo-1562259929-b4e1fd3aef09?q=80&w=2036&auto=format&fit=crop",
        displayOrder: 1,
        active: true
      },
      {
        name: "Room-by-Room Painting",
        description: "Affordable room-wise painting for single bedrooms, living rooms, or kitchens with fast 1-day turnaround.",
        vertical: "PAINTING",
        type: "SERVICE_ONLY",
        imageUrl: "https://images.unsplash.com/photo-1562259929-b4e1fd3aef09?q=80&w=2036&auto=format&fit=crop",
        secondaryImageUrl: "https://images.unsplash.com/photo-1589939705384-5185137a7f0f?q=80&w=2070&auto=format&fit=crop",
        displayOrder: 2,
        active: true
      },
      {
        name: "Interior Wall Painting",
        description: "Refresh your living room, bedrooms, and kitchen walls with vibrant colors, smooth finish, and zero odor.",
        vertical: "PAINTING",
        type: "SERVICE_ONLY",
        imageUrl: "https://images.unsplash.com/photo-1562259929-b4e1fd3aef09?q=80&w=2036&auto=format&fit=crop",
        secondaryImageUrl: "https://images.unsplash.com/photo-1589939705384-5185137a7f0f?q=80&w=2070&auto=format&fit=crop",
        displayOrder: 3,
        active: true
      },
      {
        name: "Exterior House Painting",
        description: "Weatherproof and UV-resistant exterior wall painting to protect your home against rain, sun, and algae.",
        vertical: "PAINTING",
        type: "SERVICE_ONLY",
        imageUrl: "https://images.unsplash.com/photo-1513694203232-719a280e022f?q=80&w=2069&auto=format&fit=crop",
        secondaryImageUrl: "https://images.unsplash.com/photo-1513694203232-719a280e022f?q=80&w=2069&auto=format&fit=crop",
        displayOrder: 4,
        active: true
      },
      {
        name: "Waterproofing & Wall Texture",
        description: "Advanced damp-proof coatings, crack filling, terrace waterproofing, and luxury designer stencil & texture walls.",
        vertical: "PAINTING",
        type: "SERVICE_ONLY",
        imageUrl: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=2070&auto=format&fit=crop",
        secondaryImageUrl: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=2070&auto=format&fit=crop",
        displayOrder: 5,
        active: true
      }
    ]
  },
  {
    name: "Construction & Interior Design",
    description: "Turnkey home construction, luxury interior design, renovation, false ceiling, and expert 2D/3D architectural planning.",
    vertical: "CONSTRUCTION",
    type: "BOTH",
    imageUrl: "https://images.unsplash.com/photo-1503387762-592deb58ef4e?q=80&w=2070&auto=format&fit=crop",
    secondaryImageUrl: "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?q=80&w=2070&auto=format&fit=crop",
    iconUrl: "/icons/categories/construction.png",
    displayOrder: 9,
    active: true,
    comingSoon: true,
    subCategories: [
      {
        name: "New Home Construction",
        description: "End-to-end residential and commercial building construction with quality materials and structural guarantees.",
        vertical: "CONSTRUCTION",
        type: "SERVICE_ONLY",
        imageUrl: "https://images.unsplash.com/photo-1541888946425-d0fbb18615f8?q=80&w=2070&auto=format&fit=crop",
        secondaryImageUrl: "https://images.unsplash.com/photo-1541888946425-d0fbb18615f8?q=80&w=2070&auto=format&fit=crop",
        displayOrder: 1,
        active: true
      },
      {
        name: "Renovation & Remodeling",
        description: "Complete home transformation, kitchen remodels, bathroom revamps, and structural restoration.",
        vertical: "CONSTRUCTION",
        type: "SERVICE_ONLY",
        imageUrl: "https://images.unsplash.com/photo-1503387762-592deb58ef4e?q=80&w=2070&auto=format&fit=crop",
        secondaryImageUrl: "https://images.unsplash.com/photo-1503387762-592deb58ef4e?q=80&w=2070&auto=format&fit=crop",
        displayOrder: 2,
        active: true
      },
      {
        name: "Interior Design",
        description: "Bespoke modern interiors, custom woodwork, space styling, and turnkey residential aesthetics.",
        vertical: "CONSTRUCTION",
        type: "SERVICE_ONLY",
        imageUrl: "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?q=80&w=2070&auto=format&fit=crop",
        secondaryImageUrl: "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?q=80&w=2070&auto=format&fit=crop",
        displayOrder: 3,
        active: true
      },
      {
        name: "False Ceiling & Lighting",
        description: "Designer gypsum and POP false ceilings, ambient profile lighting, and energy-efficient LED concepts.",
        vertical: "CONSTRUCTION",
        type: "SERVICE_ONLY",
        imageUrl: "https://images.unsplash.com/photo-1513694203232-719a280e022f?q=80&w=2069&auto=format&fit=crop",
        secondaryImageUrl: "https://images.unsplash.com/photo-1513694203232-719a280e022f?q=80&w=2069&auto=format&fit=crop",
        displayOrder: 4,
        active: true
      },
      {
        name: "2D/3D Design & Planning",
        description: "Architectural floor blueprints, 3D elevation renders, structural drafting, and municipal approval layouts.",
        vertical: "CONSTRUCTION",
        type: "SERVICE_ONLY",
        imageUrl: "https://images.unsplash.com/photo-1503387762-592deb58ef4e?q=80&w=2070&auto=format&fit=crop",
        secondaryImageUrl: "https://images.unsplash.com/photo-1503387762-592deb58ef4e?q=80&w=2070&auto=format&fit=crop",
        displayOrder: 5,
        active: true
      }
    ]
  }
];

const servicesData = [
  {
    slug: "photography",
    name: "Photography",
    shortDescription: "Professional wedding photography and cinematic shoots",
    fullDescription: "Capture your special moments with professional photographers, cinematic wedding films, candid photography, and premium editing services.",
    categoryGroup: "Wedding & Party Services",
    thumbnail: "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?q=80&w=2070&auto=format&fit=crop",
    bannerImage: "https://images.unsplash.com/photo-1519741497674-611481863552?q=80&w=2070&auto=format&fit=crop",
    gallery: [
      "https://images.unsplash.com/photo-1522673607200-164d1b6ce486?q=80&w=2070&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1515934751635-c81c6bc9a2d8?q=80&w=2070&auto=format&fit=crop",
    ],
    startingPrice: 15000,
    priceUnit: "per event",
    rating: 4.8,
    totalReviews: 124,
    experience: "7 Years",
    available: true,
    serviceMode: "ON_SITE",
    tags: ["Wedding", "Photography", "Cinematic"],
    featured: true,
    packages: [
      { title: "Basic Wedding Package", price: 15000, features: ["1 Photographer", "4 Hours Coverage", "100 Edited Photos"] },
      { title: "Premium Cinematic Package", price: 35000, features: ["2 Photographers", "Drone Shoot", "Cinematic Video", "Full Day Coverage"] },
    ],
    faqs: [
      { question: "Do you provide drone shots?", answer: "Yes, drone coverage is included in premium packages." },
      { question: "How many edited photos will we receive?", answer: "Usually between 100-500 depending on the package." }
    ],
    reviews: [
      { userName: "Rahul Sharma", rating: 5, comment: "Absolutely stunning photos. Every emotion captured beautifully." }
    ],
    providers: [
      { name: "Meera Sahoo", rating: 4.8, experience: "7 Years", location: "Patna", startingPrice: 15000, image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=1974&auto=format&fit=crop" }
    ]
  },
  {
    slug: "decoration",
    name: "Decoration",
    shortDescription: "Thematic floral, lighting, and wedding venue decor",
    fullDescription: "Transform your wedding venue with breathtaking floral arrangements, Mandap setups, premium lighting concepts, and custom themed decorations.",
    categoryGroup: "Wedding & Party Services",
    thumbnail: "https://images.unsplash.com/photo-1519225421980-715cb0215aed?q=80&w=2070&auto=format&fit=crop",
    bannerImage: "https://images.unsplash.com/photo-1519225421980-715cb0215aed?q=80&w=2070&auto=format&fit=crop",
    gallery: [
      "https://images.unsplash.com/photo-1519225421980-715cb0215aed?q=80&w=2070&auto=format&fit=crop"
    ],
    startingPrice: 25000,
    priceUnit: "per event",
    rating: 4.7,
    totalReviews: 96,
    experience: "5 Years",
    available: true,
    serviceMode: "ON_SITE",
    tags: ["Decor", "Flowers", "Mandap", "Lighting"],
    featured: true,
    packages: [
      { title: "Standard Decor", price: 25000, features: ["Stage Decoration", "Entry Gate Floral Setup", "Basic Lighting"] },
      { title: "Royal Thematic Decor", price: 75000, features: ["Royal Mandap Setup", "Bespoke Lighting Design", "Full Venue Floral Drape", "Photobooth Spot"] },
    ],
    faqs: [
      { question: "Do you customize setups based on color themes?", answer: "Yes, we fully customize decor colors according to your choice." }
    ],
    reviews: [
      { userName: "Kriti Sen", rating: 5, comment: "The decor was magical. It looked like a fairytale wedding!" }
    ],
    providers: [
      { name: "Chef Jahan", rating: 4.7, experience: "5 Years", location: "Patna", startingPrice: 25000, image: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?q=80&w=2070&auto=format&fit=crop" }
    ]
  },
  {
    slug: "catering",
    name: "Catering",
    shortDescription: "Premium wedding catering and multi-cuisine dining",
    fullDescription: "Delight your guests with bespoke wedding catering, rich multi-cuisine buffets, live interactive counters, and high-end hospitality services.",
    categoryGroup: "Wedding & Party Services",
    thumbnail: "https://images.unsplash.com/photo-1555244162-803834f70033?q=80&w=2070&auto=format&fit=crop",
    bannerImage: "https://images.unsplash.com/photo-1555244162-803834f70033?q=80&w=2070&auto=format&fit=crop",
    gallery: [],
    startingPrice: 450,
    priceUnit: "per plate",
    rating: 4.9,
    totalReviews: 184,
    experience: "10 Years",
    available: true,
    serviceMode: "ON_SITE",
    tags: ["Catering", "Food", "Buffet", "Live Counters"],
    featured: true,
    packages: [
      { title: "Silver Menu", price: 450, features: ["2 Welcome Drinks", "2 Starters", "Main Course (6 items)", "1 Dessert"] },
      { title: "Royal Gold Menu", price: 1200, features: ["5 Welcome Drinks", "6 Starters", "Main Course (12 items)", "Live Counter Choice", "3 Desserts"] }
    ],
    faqs: [
      { question: "Do you offer pure vegetarian menus?", answer: "Yes, we specialize in both pure vegetarian and mixed menus." }
    ],
    reviews: [
      { userName: "Amit Sinha", rating: 5, comment: "Food was outstanding, guests loved every dish!" }
    ],
    providers: [
      { name: "Marcus Thorne", rating: 4.9, experience: "10 Years", location: "Pan-India", startingPrice: 450, image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=600&auto=format&fit=crop" }
    ]
  },
  {
    slug: "pandit-service",
    name: "Pandit for Puja & Wedding Occasions",
    shortDescription: "Experienced Vedic Pandits for weddings, Griha Pravesh, Hawan, and sacred ceremonies across India",
    fullDescription: "Book certified, learned Vedic Pandits & Acharyas for all sacred ceremonies and family occasions across India. From full Vedic wedding rituals (Vivah Sanskar), pre-wedding Haldi & Tilak, to Griha Pravesh, Satyanarayan Katha, Rudrabhishek, Hawan, and Navgrah Shanti. Complete ritual guidance with authentic Sanskrit Vedic mantras, detailed samagri checklist, and Shubh Muhurat consultation included.",
    categoryGroup: "Wedding & Party Services",
    thumbnail: "https://images.unsplash.com/photo-1609358905581-e5381612486e?q=80&w=2070&auto=format&fit=crop",
    bannerImage: "https://images.unsplash.com/photo-1609358905581-e5381612486e?q=80&w=2070&auto=format&fit=crop",
    gallery: [
      "https://images.unsplash.com/photo-1609358905581-e5381612486e?q=80&w=2070&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1545232979-8bf68ee9b1af?q=80&w=2070&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?q=80&w=2070&auto=format&fit=crop"
    ],
    startingPrice: 2100,
    priceUnit: "per ceremony",
    rating: 4.9,
    totalReviews: 215,
    experience: "12+ Years",
    available: true,
    serviceMode: "ON_SITE",
    tags: ["Pandit", "Purohit", "Wedding", "Puja", "Hawan", "Griha Pravesh", "Satyanarayan Katha", "Vedic"],
    featured: true,
    packages: [
      {
        title: "Satyanarayan Katha & Hawan",
        price: 2100,
        features: ["Complete Shri Satyanarayan Puja & 5 Chapter Katha", "Hawan & Purnahuti rituals", "Aarti & Prasad blessing", "1 Verified Vedic Pandit", "Approx. 2.5 - 3 Hours"]
      },
      {
        title: "Griha Pravesh & Vastu Shanti",
        price: 4500,
        features: ["Dwar Puja, Kalash Sthapana & Navgrah Puja", "Vastu Dosh Nivaran & Shanti Hawan", "Ganesh-Lakshmi Abhishek & Shankh Naad", "Kitchen First Cooking (Doodh Ubalna) blessing", "Experienced Acharya (3.5 - 4 Hours)"]
      },
      {
        title: "Pre-Wedding Rituals (Engagement / Roka / Tilak)",
        price: 5100,
        features: ["Shubh Muhurat calculation & Sankalp", "Ganesh & Gauri Puja, Tilak Vidhi", "Ring Ceremony & family blessings", "Haldi / Mehendi auspicious sanctification", "Vedic Pandit with complete guidance"]
      },
      {
        title: "Wedding Ceremony (Vivah Sanskar)",
        price: 11000,
        features: ["Full Vedic Vivah Rituals (2 Certified Pandits)", "Mandap Sthapana, Dwar Pooja, Jai Mala", "Kanyadaan, Panigrahana & Hasta Melap", "Agni Sthapana, Saptapadi (7 Pheras) & Laja Homa", "Sindoor Daan, Mangalsutra & Ashirwad Samaroh"]
      },
      {
        title: "Rudrabhishek & Mahamrityunjaya Puja",
        price: 3500,
        features: ["Laghu Rudri Path with Vedic Chanting", "Panchamrit & Gangajal Shivling Abhishek", "Bilva Patra & 108 Name Archana", "Aarti, Hawan & Raksha Sutra blessing", "Duration: 2.5 - 3 Hours"]
      },
      {
        title: "Namkaran / Mundan / Janeu Sanskar",
        price: 3100,
        features: ["Traditional Sanskar as per Vedic astrology", "Nakshatra & Rashi calculation for auspicious name", "Ganesh Puja, Navgrah & Homa rituals", "Ayushya Sukta & family Ashirwad", "Duration: 2 - 2.5 Hours"]
      }
    ],
    faqs: [
      { question: "Will the Pandit bring the Puja Samagri?", answer: "We provide a comprehensive samagri checklist well in advance. Alternatively, you can request an all-inclusive puja samagri kit arranged by our team." },
      { question: "Can we request a Pandit following our regional customs?", answer: "Yes, absolutely! We have verified Vedic Pandits proficient in North Indian, Bihari, Maithil, Bhojpuri, Marwari, Bengali, Gujarati, and South Indian customs." },
      { question: "Is Shubh Muhurat consultation included?", answer: "Yes, once you book, our Vedic Acharya will consult with you to determine the exact auspicious Shubh Muhurat based on your Gotra and Nakshatra." }
    ],
    reviews: [
      { userName: "Vikramaditya Roy", rating: 5, comment: "Pandit ji performed our Griha Pravesh with such devotion and explained the meaning of every mantra. Entire family was very pleased." },
      { userName: "Ananya Mishra", rating: 5, comment: "Booked for our brother's wedding ceremony. The rituals were conducted strictly according to Vedic traditions without any rush. Highly recommended!" }
    ],
    providers: [
      { name: "Acharya Ramashray Shastri", rating: 4.9, experience: "15 Years", location: "Pan-India", startingPrice: 2100, image: "https://images.unsplash.com/photo-1544717305-2782549b5136?q=80&w=1974&auto=format&fit=crop" },
      { name: "Pt. Devendra Upadhyay", rating: 4.8, experience: "11 Years", location: "Pan-India", startingPrice: 2100, image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=600&auto=format&fit=crop" }
    ]
  },
  {
    slug: "home-cctv",
    name: "Home CCTV Installation",
    shortDescription: "Home and residential security camera setups",
    fullDescription: "Secure your home with high-definition IP cameras, motion-activated alert systems, real-time mobile app streaming, and local+cloud recording setups.",
    categoryGroup: "House Services & Repair", // CCTV lives under House Services (the old "CCTV Security" category is no longer seeded)
    thumbnail: "https://res.cloudinary.com/bnmn9cbp/image/upload/v1790315770/TiptoBook/services/cctv-main.jpg",
    bannerImage: "https://res.cloudinary.com/bnmn9cbp/image/upload/v1790315770/TiptoBook/services/cctv-main.jpg",
    gallery: ["https://res.cloudinary.com/bnmn9cbp/image/upload/v1790315770/TiptoBook/services/cctv-main.jpg"],
    startingPrice: 499,
    priceUnit: "per visit",
    rating: 4.6,
    totalReviews: 87,
    experience: "5 Years",
    available: true,
    serviceMode: "AT_HOME",
    tags: ["CCTV", "Home Security", "IP Cameras", "Installation"],
    featured: true,
    packages: [
      { title: "Basic Setup", price: 499, features: ["Camera Installation (up to 2)", "Mobile App Config", "1 Month Support"] },
      { title: "Full Home Surveillance", price: 1999, features: ["Full Installation (up to 4 cameras)", "Network Configuration", "Alert Alerts Tuning", "6 Months Warranty"] }
    ],
    faqs: [
      { question: "Do you provide emergency service?", answer: "Yes, emergency support is available 24/7." }
    ],
    reviews: [
      { userName: "Aman Kumar", rating: 5, comment: "Quick response and affordable pricing." }
    ],
    providers: [
      { name: "PowerFix Electricians", rating: 4.7, experience: "6 Years", location: "Patna", startingPrice: 599, image: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?q=80&w=1974&auto=format&fit=crop" }
    ]
  },
  {
    slug: "commercial-cctv",
    name: "Commercial CCTV Setup",
    shortDescription: "Business-scale camera infrastructure and control stations",
    fullDescription: "Enterprise-grade multi-camera networks, digital video recorders (NVR), central monitoring consoles, AI analytics, and high-performance server integration.",
    categoryGroup: "House Services & Repair",
    thumbnail: "https://res.cloudinary.com/bnmn9cbp/image/upload/v1790315770/TiptoBook/services/cctv-main.jpg",
    bannerImage: "https://res.cloudinary.com/bnmn9cbp/image/upload/v1790315770/TiptoBook/services/cctv-main.jpg",
    gallery: [],
    startingPrice: 24999,
    priceUnit: "per setup",
    rating: 4.4,
    totalReviews: 63,
    experience: "4 Years",
    available: true,
    serviceMode: "AT_HOME",
    tags: ["CCTV", "Commercial", "Business", "Security"],
    featured: false,
    packages: [
      { title: "Basic Commercial Setup", price: 24999, features: ["4 High-Res Cameras", "NVR Recorder (1TB)", "Central Consol Config"] },
      { title: "Enterprise AI Security", price: 99999, features: ["16+ IP Cameras", "NVR Server (4TB)", "AI Face Detection Alerts", "1 Year Support AMC"] }
    ],
    faqs: [
      { question: "Do you bring your own tools?", answer: "Yes, all tools and basic spare parts are carried by our installers." }
    ],
    reviews: [
      { userName: "Ravi Prasad", rating: 4, comment: "Fixed the issues quickly, good service." }
    ],
    providers: [
      { name: "AquaFix Plumbers", rating: 4.5, experience: "5 Years", location: "Patna", startingPrice: 24999, image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=1974&auto=format&fit=crop" }
    ]
  },
  {
    slug: "cctv-maintenance",
    name: "Security Maintenance",
    shortDescription: "CCTV maintenance, wire repairs, and software updates",
    fullDescription: "Comprehensive health check for your security network. Includes camera cleaning, wiring check, software updates, hard drive optimization, and alert testing.",
    categoryGroup: "House Services & Repair",
    thumbnail: "https://res.cloudinary.com/bnmn9cbp/image/upload/v1790315770/TiptoBook/services/cctv-main.jpg",
    bannerImage: "https://res.cloudinary.com/bnmn9cbp/image/upload/v1790315770/TiptoBook/services/cctv-main.jpg",
    gallery: [],
    startingPrice: 699,
    priceUnit: "per session",
    rating: 4.5,
    totalReviews: 112,
    experience: "3 Years",
    available: true,
    serviceMode: "AT_HOME",
    tags: ["Maintenance", "CCTV", "Repair", "Wiring"],
    featured: false,
    packages: [
      { title: "Basic Clean & Tune", price: 699, features: ["Camera Lens Cleaning", "Hard Drive Check", "Wiring Audit"] },
      { title: "Full System Refurbish", price: 2499, features: ["Full rewiring checks", "NVR Firmware Update", "Cloud Backup Integration", "30-day Free Support"] }
    ],
    faqs: [
      { question: "Do you provide cleaning supplies?", answer: "Yes, all specialized equipment and solutions are included." }
    ],
    reviews: [
      { userName: "Pooja Mishra", rating: 5, comment: "The system feels brand new and feeds are clearer!" }
    ],
    providers: [
      { name: "SparkleClean Services", rating: 4.6, experience: "4 Years", location: "Patna", startingPrice: 699, image: "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?q=80&w=1974&auto=format&fit=crop" }
    ]
  },
  {
    slug: "smart-locks",
    name: "Smart Lock Installation",
    shortDescription: "Digital smart locks and biometrics integration",
    fullDescription: "Upgrade your main door with high-security electronic smart locks, biometric fingerprint access, Wi-Fi remote unlock control, and smart home integration.",
    categoryGroup: "House Services & Repair",
    thumbnail: "https://res.cloudinary.com/bnmn9cbp/image/upload/v1790315770/TiptoBook/services/cctv-main.jpg",
    bannerImage: "https://res.cloudinary.com/bnmn9cbp/image/upload/v1790315770/TiptoBook/services/cctv-main.jpg",
    gallery: [],
    startingPrice: 599,
    priceUnit: "per visit",
    rating: 4.5,
    totalReviews: 76,
    experience: "6 Years",
    available: true,
    serviceMode: "AT_HOME",
    tags: ["Smart Lock", "Security", "Biometric", "Home Setup"],
    featured: false,
    packages: [
      { title: "Basic Smart Lock Install", price: 599, features: ["Lock Installation", "Keypad Configuration", "App Linking Support"] },
      { title: "Premium Biometric Suite", price: 1799, features: ["Biometric Lock Install", "Smart Home Link", "Backup Key Config", "1 Month Warranty"] }
    ],
    faqs: [
      { question: "How long does installation take?", answer: "A standard installation takes about 1-2 hours." }
    ],
    reviews: [
      { userName: "Vikram Singh", rating: 4, comment: "Highly professional, locks work beautifully." }
    ],
    providers: [
      { name: "CoolTech AC Services", rating: 4.6, experience: "7 Years", location: "Patna", startingPrice: 599, image: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?q=80&w=1974&auto=format&fit=crop" }
    ]
  },
  {
    slug: "wedding-car-rental",
    name: "Wedding Car Rental",
    shortDescription: "Decorated cars for weddings & special occasions with professional driver",
    fullDescription: "Make your big day memorable with our decorated wedding cars. Choose a 5-seater or 7-seater variation — complete with floral décor and a professional chauffeur for full-day coverage.",
    categoryGroup: "Vehicle Rental",
    thumbnail: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?q=80&w=2070&auto=format&fit=crop",
    bannerImage: "https://images.unsplash.com/photo-1502877338535-766e1452684a?q=80&w=2072&auto=format&fit=crop",
    gallery: [],
    startingPrice: 7999,
    priceUnit: "per event",
    rating: 4.8,
    totalReviews: 89,
    experience: "10 Years",
    available: true,
    serviceMode: "RENTAL",
    tags: ["Cars", "Wedding", "Decorated", "Premium"],
    featured: true,
    packages: [
      { title: "5 Seater Wedding Car", price: 7999, image: "https://images.unsplash.com/photo-1502877338535-766e1452684a?q=80&w=600&auto=format&fit=crop", features: ["Sedan or similar", "4+1 Seats", "Floral Décor Included", "Professional Driver"] },
      { title: "7 Seater Wedding Car", price: 9999, image: "https://images.unsplash.com/photo-1563720223185-11003d516935?q=80&w=600&auto=format&fit=crop", features: ["Innova or similar", "6+1 Seats", "Floral Décor Included", "Professional Driver"] }
    ],
    faqs: [
      { question: "Which cars are available for wedding rentals?", answer: "Both 5-seater sedans (Dzire / Honda City or similar) and 7-seater MPVs (Innova / Ertiga or similar) are available. Any one of the selected variation is randomly assigned to your booking." },
      { question: "Is car decoration included?", answer: "Yes, floral decoration of the car is included in every wedding rental package. Premium decoration themes can be arranged on request at extra cost." },
      { question: "How many hours is the car available for?", answer: "Wedding rentals include full-day coverage of up to 10 hours. Extra hours are charged at the hourly rate mentioned at checkout." },
      { question: "Can I choose a specific car model?", answer: "Specific models cannot be guaranteed — a car from your selected seating variation is randomly assigned. All cars in our fleet are late-model, AC, and chauffeur-driven." }
    ],
    reviews: [
      { userName: "Ananya Gupta", rating: 5, comment: "Absolutely stunning car, made our wedding day perfect!" }
    ]
  },
  {
    slug: "outstation-car-rental",
    name: "Daily Car Rental",
    shortDescription: "Daily and outstation car rentals with verified commercial drivers and clean AC cabs",
    fullDescription: "Inter-city and local travel with fixed transparent rates, zero toll confusion, and 24/7 roadside assistance. Clean AC sedans and spacious 7-seater SUVs with professional chauffeurs.",
    categoryGroup: "Vehicle Rental",
    vertical: "VEHICLE_RENTAL",
    thumbnail: "https://res.cloudinary.com/bnmn9cbp/image/upload/v1790315770/TiptoBook/services/outstation-airport-cab.jpg",
    bannerImage: "https://res.cloudinary.com/bnmn9cbp/image/upload/v1790315770/TiptoBook/services/outstation-airport-cab.jpg",
    gallery: [
      "https://res.cloudinary.com/bnmn9cbp/image/upload/v1790315770/TiptoBook/services/outstation-airport-cab.jpg",
      "https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?q=80&w=1200&auto=format&fit=crop"
    ],
    startingPrice: 3499,
    priceUnit: "per trip",
    rating: 4.8,
    totalReviews: 167,
    experience: "8 Years",
    available: true,
    serviceMode: "RENTAL",
    tags: ["Cars", "Cab", "Airport", "Outstation", "Rental", "Everyday"],
    featured: true,
    packages: [
      { title: "Airport Transfer (Sedan)", price: 1299, image: "https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?q=80&w=600&auto=format&fit=crop", features: ["AC Sedan (Dzire / Etios)", "Luggage Assistance", "Flight Tracking", "Toll Included"] },
      { title: "Outstation Round Trip (SUV)", price: 3499, image: "https://res.cloudinary.com/bnmn9cbp/image/upload/v1790315770/TiptoBook/services/outstation-airport-cab.jpg", features: ["7-Seater Ertiga / Innova", "Chauffeur Driven", "250 KM Included", "Clean Sanitized Cab"] }
    ],
    faqs: [
      { question: "Are toll taxes and driver allowance included?", answer: "Base fares cover driver allowance. State toll taxes and parking fees are either included in package pricing or clearly billed as per actual receipts." },
      { question: "Can I book for outstation one-way trips?", answer: "Yes, we offer both dedicated one-way drops and flexible multi-day round trip bookings." },
      { question: "How are the drivers verified?", answer: "All chauffeurs have commercial driving licenses, minimum 5 years experience, and verified background checks." }
    ],
    reviews: [
      { userName: "Rajesh Kumar", rating: 5, comment: "Punctual airport pickup, very courteous driver and spotless AC cab!" },
      { userName: "Pooja Sharma", rating: 5, comment: "Great experience for our outstation family trip. Safe and comfortable driving." }
    ]
  },
  {
    slug: "school-tuition",
    name: "School Tuition",
    shortDescription: "Personalized home tuition for Classes 1–12",
    fullDescription: "Comprehensive home tuition matching for students in Classes 1 to 12. Experienced tutors available for CBSE, ICSE, and State Boards in all major subjects including Math, Science, and English.",
    categoryGroup: "Home Tuition",
    thumbnail: "https://images.unsplash.com/photo-1427504494785-3a9ca7044f45?q=80&w=2070&auto=format&fit=crop",
    bannerImage: "https://images.unsplash.com/photo-1427504494785-3a9ca7044f45?q=80&w=2070&auto=format&fit=crop",
    gallery: [],
    startingPrice: 1500,
    priceUnit: "per month",
    rating: 4.7,
    totalReviews: 142,
    experience: "5 Years",
    available: true,
    serviceMode: "AT_HOME",
    tags: ["Tuition", "School", "Education", "Home Tutor"],
    featured: true,
    packages: [
      { title: "Primary Classes (1-5)", price: 1500, features: ["All Subjects", "3 Days / Week", "Monthly Progress Tests"] },
      { title: "High School (9-10)", price: 3000, features: ["Math & Science Focus", "5 Days / Week", "Board Exam Prep", "Weekly Test Series"] }
    ],
    faqs: [
      { question: "Are your tutors background-verified?", answer: "Yes, all tutors undergo strict identity checks and academic vetting." }
    ],
    reviews: [
      { userName: "Sumit Verma", rating: 5, comment: "Our daughter's math grades improved significantly." }
    ],
    providers: [
      { name: "Academic Achievers Academy", rating: 4.7, experience: "5 Years", location: "Patna", startingPrice: 1500, image: "https://images.unsplash.com/photo-1544717305-2782549b5136?q=80&w=1974&auto=format&fit=crop" }
    ]
  },
  {
    slug: "online-tuition",
    name: "Online Tuition",
    shortDescription: "Interactive online classes with expert tutors",
    fullDescription: "Highly interactive online classes with top educators. Enjoy flexible schedules, one-on-one live doubt solving, interactive whiteboards, and recorded sessions for revision.",
    categoryGroup: "Home Tuition",
    thumbnail: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=2070&auto=format&fit=crop",
    bannerImage: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=2070&auto=format&fit=crop",
    gallery: [],
    startingPrice: 1200,
    priceUnit: "per month",
    rating: 4.6,
    totalReviews: 89,
    experience: "4 Years",
    available: true,
    serviceMode: "REMOTE",
    tags: ["Tuition", "Online", "Education", "Webinar"],
    featured: false,
    packages: [
      { title: "Weekly Group Sessions", price: 1200, features: ["Small Batch (Max 5)", "Doubt Clearing Sessions", "Access to Study Material"] },
      { title: "1-on-1 Personal Mentor", price: 3500, features: ["Exclusive Live Mentor", "Custom Pace & Schedule", "Daily Homework Help", "Parent Dashboard Access"] }
    ],
    faqs: [
      { question: "What tools do I need for online classes?", answer: "A laptop/tablet with high-speed internet and Zoom/Meet is required." }
    ],
    reviews: [
      { userName: "Rakesh Ranjan", rating: 4, comment: "Very convenient and interactive platform." }
    ],
    providers: [
      { name: "Global EduTech Partners", rating: 4.6, experience: "4 Years", location: "Patna", startingPrice: 1200, image: "https://images.unsplash.com/photo-1506784983877-45594efa4cbe?q=80&w=2068&auto=format&fit=crop" }
    ]
  },
  {
    slug: "competitive-exam-coaching",
    name: "Competitive Exam Coaching",
    shortDescription: "Expert coaching for JEE, NEET, and competitive exams",
    fullDescription: "Rigorous preparation support for key competitive exams like JEE Main/Advanced, NEET, Olympiads, and NTSE. Taught by top subject matter experts with proven track records.",
    categoryGroup: "Home Tuition",
    thumbnail: "https://images.unsplash.com/photo-1506784983877-45594efa4cbe?q=80&w=2068&auto=format&fit=crop",
    bannerImage: "https://images.unsplash.com/photo-1506784983877-45594efa4cbe?q=80&w=2068&auto=format&fit=crop",
    gallery: [],
    startingPrice: 3000,
    priceUnit: "per month",
    rating: 4.9,
    totalReviews: 215,
    experience: "8 Years",
    available: true,
    serviceMode: "AT_HOME",
    tags: ["JEE", "NEET", "Coaching", "Exams"],
    featured: true,
    packages: [
      { title: "Foundation Course (9-10)", price: 3000, features: ["Science & Math Basics", "Mock Test Papers", "Mental Ability sessions"] },
      { title: "JEE/NEET Crash Course", price: 8000, features: ["Physics, Chemistry, Math/Bio", "Daily Practice Problems (DPPs)", "Weekly Mock Tests", "Doubt Solvers Support"] }
    ],
    faqs: [
      { question: "Do you provide test series?", answer: "Yes, standard mock tests and analytics report are included." }
    ],
    reviews: [
      { userName: "Ankit Kumar", rating: 5, comment: "Helped me secure a great rank in JEE Mains." }
    ],
    providers: [
      { name: "Apex Coaching Classes", rating: 4.9, experience: "8 Years", location: "Patna", startingPrice: 3000, image: "https://images.unsplash.com/photo-1544717305-2782549b5136?q=80&w=1974&auto=format&fit=crop" }
    ]
  },
  {
    slug: "language-classes",
    name: "Language Classes",
    shortDescription: "Learn spoken English, French, German, and more",
    fullDescription: "Learn new languages or polish your spoken English with native-level certified language trainers. Ideal for students, professionals, and study-abroad aspirants.",
    categoryGroup: "Home Tuition",
    thumbnail: "https://images.unsplash.com/photo-1544717305-2782549b5136?q=80&w=1974&auto=format&fit=crop",
    bannerImage: "https://images.unsplash.com/photo-1544717305-2782549b5136?q=80&w=1974&auto=format&fit=crop",
    gallery: [],
    startingPrice: 699,
    priceUnit: "per session",
    rating: 4.5,
    totalReviews: 64,
    experience: "6 Years",
    available: true,
    serviceMode: "AT_HOME",
    tags: ["Languages", "English", "French", "German"],
    featured: false,
    packages: [
      { title: "Spoken English Basic", price: 699, features: ["Grammar Essentials", "Vocabulary building", "Daily Conversations"] },
      { title: "Foreign Language Special", price: 1500, features: ["French/German A1 Level Prep", "Reading & Writing practice", "Audio comprehension"] }
    ],
    faqs: [
      { question: "Are study materials included?", answer: "Yes, PDF textbooks and worksheets are shared for free." }
    ],
    reviews: [
      { userName: "Simran Kaur", rating: 5, comment: "Excellent French lessons! Very interactive." }
    ],
    providers: [
      { name: "Vanguard Language Hub", rating: 4.6, experience: "6 Years", location: "Patna", startingPrice: 699, image: "https://images.unsplash.com/photo-1506784983877-45594efa4cbe?q=80&w=2068&auto=format&fit=crop" }
    ]
  },
  {
    slug: "maid-service",
    name: "Maid Service",
    shortDescription: "Daily cleaning, dusting, and sweeping services",
    fullDescription: "Background-verified, professional, and reliable daily maid services for sweeping, mopping, utensil washing, and keeping your home clean and hygienic.",
    categoryGroup: "House Help",
    thumbnail: "https://images.unsplash.com/photo-1581578731548-c64695cc6952?q=80&w=2070&auto=format&fit=crop",
    bannerImage: "https://images.unsplash.com/photo-1581578731548-c64695cc6952?q=80&w=2070&auto=format&fit=crop",
    gallery: [],
    startingPrice: 2000,
    priceUnit: "per month",
    rating: 4.8,
    totalReviews: 195,
    experience: "4 Years",
    available: true,
    serviceMode: "AT_HOME",
    tags: ["Maid", "Cleaning", "Housekeeping", "Helper"],
    featured: true,
    packages: [
      { title: "Standard Housekeeping", price: 2000, features: ["Daily Sweeping & Mopping", "Utensil Washing", "Light dusting"] },
      { title: "Premium Full-Day Maid", price: 4500, features: ["All standard features", "Laundry & Ironing", "Kitchen cleaning", "Flexible hours"] }
    ],
    faqs: [
      { question: "Are your maids background verified?", answer: "Yes, police verification and ID checks are completed for all partners." }
    ],
    reviews: [
      { userName: "Deepak Joshi", rating: 5, comment: "Very punctual and cleans the house perfectly." }
    ],
    providers: [
      { name: "Homely Comfort Housekeepers", rating: 4.8, experience: "4 Years", location: "Patna", startingPrice: 2000, image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=1974&auto=format&fit=crop" }
    ]
  },
  {
    slug: "cooking-service",
    name: "Cooking Service",
    shortDescription: "Delicious home-cooked healthy meals",
    fullDescription: "Hire highly experienced home cooks and professional chefs for preparation of hygienic, delicious, and customized home-cooked meals (Veg/Non-Veg) matching your taste.",
    categoryGroup: "House Help",
    thumbnail: "https://images.unsplash.com/photo-1556910103-1c02745aae4d?q=80&w=2070&auto=format&fit=crop",
    bannerImage: "https://images.unsplash.com/photo-1556910103-1c02745aae4d?q=80&w=2070&auto=format&fit=crop",
    gallery: [],
    startingPrice: 3000,
    priceUnit: "per month",
    rating: 4.7,
    totalReviews: 124,
    experience: "5 Years",
    available: true,
    serviceMode: "AT_HOME",
    tags: ["Cook", "Chef", "Food", "Kitchen"],
    featured: true,
    packages: [
      { title: "Single Meal Cook", price: 3000, features: ["Lunch or Dinner preparation", "Daily clean-up of cooktop", "Simple Indian Menus"] },
      { title: "Full Day Cook", price: 6000, features: ["Breakfast, Lunch, & Dinner prep", "Dietary adjustments (low salt/sugar)", "Up to 5 family members", "Snack prep support"] }
    ],
    faqs: [
      { question: "Does the cook buy groceries?", answer: "Grocery shopping can be arranged at an additional cost, or you can provide materials." }
    ],
    reviews: [
      { userName: "Sneha Kapoor", rating: 5, comment: "Cook makes excellent North Indian dishes. Very polite too." }
    ],
    providers: [
      { name: "Patna Foodies Kitchen Cooks", rating: 4.7, experience: "5 Years", location: "Patna", startingPrice: 3000, image: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?q=80&w=2070&auto=format&fit=crop" }
    ]
  },
  {
    slug: "babysitting-nanny",
    name: "Babysitting / Nanny",
    shortDescription: "Caring child care and babysitting services",
    fullDescription: "Trained, gentle, and child-loving nannies and babysitters to support your family. Experienced in child feeding, playtime interaction, and maintaining a safe and clean environment for kids.",
    categoryGroup: "House Help",
    thumbnail: "https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?q=80&w=2038&auto=format&fit=crop",
    bannerImage: "https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?q=80&w=2038&auto=format&fit=crop",
    gallery: [],
    startingPrice: 5000,
    priceUnit: "per month",
    rating: 4.6,
    totalReviews: 54,
    experience: "3 Years",
    available: true,
    serviceMode: "AT_HOME",
    tags: ["Nanny", "Babysitting", "Child Care", "Toddler"],
    featured: false,
    packages: [
      { title: "Part-Time Nanny", price: 5000, features: ["4 Hours Daily Coverage", "Feeding support", "Safety Monitoring", "Creative Play"] },
      { title: "Full-Time Care Nanny", price: 10000, features: ["8-10 Hours Daily Coverage", "Bathing & dressing support", "Nap schedule maintenance", "Homework/reading support"] }
    ],
    faqs: [
      { question: "Do babysitters have CPR training?", answer: "Many of our elite nannies are certified in basic child safety and first aid." }
    ],
    reviews: [
      { userName: "Ankita Patel", rating: 4, comment: "Excellent nanny. Very patient with my active toddler." }
    ],
    providers: [
      { name: "TinyTots Babysitting Co.", rating: 4.6, experience: "3 Years", location: "Patna", startingPrice: 5000, image: "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?q=80&w=1974&auto=format&fit=crop" }
    ]
  },
  {
    slug: "elder-care",
    name: "Elder Care / Patient Care",
    shortDescription: "Compassionate nursing and elder assistance",
    fullDescription: "Dedicated elderly care assistants and home nurse aides to assist your loved ones with daily activities, medication schedules, mobility support, and companionship.",
    categoryGroup: "House Help",
    thumbnail: "https://images.unsplash.com/photo-1576765608535-5f04d1e3f289?q=80&w=2018&auto=format&fit=crop",
    bannerImage: "https://images.unsplash.com/photo-1576765608535-5f04d1e3f289?q=80&w=2018&auto=format&fit=crop",
    gallery: [],
    startingPrice: 8000,
    priceUnit: "per month",
    rating: 4.8,
    totalReviews: 96,
    experience: "7 Years",
    available: true,
    serviceMode: "AT_HOME",
    tags: ["Elder Care", "Senior", "Patient Care", "Nurse Helper"],
    featured: false,
    packages: [
      { title: "Day Companion", price: 8000, features: ["Medication reminders", "Daily walk support", "Companion talks (4 hrs/day)"] },
      { title: "Full-Time Nursing Assistant", price: 15000, features: ["10 Hours daily assistance", "Grooming & bathing help", "Vitals monitoring", "Doctor coordination support"] }
    ],
    faqs: [
      { question: "Do they handle medical injections?", answer: "They provide general caregiver support. For medical nursing like IVs or injections, ask for our specialized nurse list." }
    ],
    reviews: [
      { userName: "Prabhat Sinha", rating: 5, comment: "Provided excellent care for my grandfather post-surgery." }
    ],
    providers: [
      { name: "Caring Hearts Elder Care", rating: 4.8, experience: "7 Years", location: "Patna", startingPrice: 8000, image: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?q=80&w=1974&auto=format&fit=crop" }
    ]
  },
  {
    slug: "plumbing",
    name: "Plumbing",
    shortDescription: "Expert plumbing repairs, installations, and drainage solutions",
    fullDescription: "Get reliable plumbing services at your doorstep — from leaky taps and pipe fitting to bathroom installations, water tank repairs, and complete drainage solutions by certified plumbers.",
    categoryGroup: "House Services & Repair",
    thumbnail: "https://images.unsplash.com/photo-1585704032915-c3400ca199e7?q=80&w=2070&auto=format&fit=crop",
    bannerImage: "https://images.unsplash.com/photo-1585704032915-c3400ca199e7?q=80&w=2070&auto=format&fit=crop",
    gallery: [],
    startingPrice: 199,
    priceUnit: "per visit",
    rating: 4.6,
    totalReviews: 178,
    experience: "6 Years",
    available: true,
    serviceMode: "AT_HOME",
    tags: ["Plumbing", "Leak Repair", "Pipe Fitting", "Drainage"],
    featured: true,
    packages: [
      { title: "Basic Repair Visit", price: 199, features: ["Tap/Faucet Repair", "Minor Leak Fix", "Inspection & Diagnosis"] },
      { title: "Complete Plumbing Overhaul", price: 1499, features: ["Full Pipe Inspection", "Bathroom Fitting", "Water Tank Repair", "Drainage Cleaning", "1 Month Warranty"] }
    ],
    faqs: [
      { question: "Do plumbers bring their own tools?", answer: "Yes, all tools and basic spare parts are carried by our plumbers." },
      { question: "Is there a warranty on repairs?", answer: "Yes, all repairs come with a 30-day service warranty." }
    ],
    reviews: [
      { userName: "Rajesh Kumar", rating: 5, comment: "Fixed the bathroom leak in 30 minutes. Very professional." }
    ],
    providers: [
      { name: "AquaFix Plumbers", rating: 4.6, experience: "6 Years", location: "Patna", startingPrice: 199, image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=1974&auto=format&fit=crop" }
    ]
  },
  {
    slug: "electrician",
    name: "Electrician",
    shortDescription: "Certified electricians for wiring, repairs, and installations",
    fullDescription: "Professional electrical services including switchboard repair, fan & light installation, wiring & rewiring, inverter setup, MCB/fuse box repair, and complete home electrical safety audits.",
    categoryGroup: "House Services & Repair",
    thumbnail: "https://images.unsplash.com/photo-1621905252507-b35492cc74b4?q=80&w=2069&auto=format&fit=crop",
    bannerImage: "https://images.unsplash.com/photo-1621905252507-b35492cc74b4?q=80&w=2069&auto=format&fit=crop",
    gallery: [],
    startingPrice: 149,
    priceUnit: "per visit",
    rating: 4.7,
    totalReviews: 215,
    experience: "5 Years",
    available: true,
    serviceMode: "AT_HOME",
    tags: ["Electrician", "Wiring", "Fan Installation", "Switchboard"],
    featured: true,
    packages: [
      { title: "Quick Fix Visit", price: 149, features: ["Switch/Socket Repair", "Fan Repair", "Light Installation"] },
      { title: "Full Home Electrical Service", price: 999, features: ["Complete Wiring Check", "MCB Box Inspection", "Fan & Light Install (up to 3)", "Inverter Setup Support", "Safety Audit"] }
    ],
    faqs: [
      { question: "Are your electricians certified?", answer: "Yes, all electricians are licensed and background-verified." },
      { question: "Do you handle high-voltage work?", answer: "Yes, we handle both domestic and commercial electrical work." }
    ],
    reviews: [
      { userName: "Sunita Devi", rating: 5, comment: "Installed 3 ceiling fans perfectly. Clean and fast work." }
    ],
    providers: [
      { name: "PowerFix Electricians", rating: 4.7, experience: "5 Years", location: "Patna", startingPrice: 149, image: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?q=80&w=1974&auto=format&fit=crop" }
    ]
  },
  {
    slug: "carpentry",
    name: "Carpentry",
    shortDescription: "Skilled carpenters for furniture repair and custom woodwork",
    fullDescription: "Hire expert carpenters for furniture assembly, door & window repair, kitchen cabinet fitting, wardrobe customization, bed repair, and all types of wooden fixture work.",
    categoryGroup: "House Services & Repair",
    thumbnail: "https://images.unsplash.com/photo-1504148455328-c376907d081c?q=80&w=2057&auto=format&fit=crop",
    bannerImage: "https://images.unsplash.com/photo-1504148455328-c376907d081c?q=80&w=2057&auto=format&fit=crop",
    gallery: [],
    startingPrice: 299,
    priceUnit: "per visit",
    rating: 4.5,
    totalReviews: 134,
    experience: "7 Years",
    available: true,
    serviceMode: "AT_HOME",
    tags: ["Carpentry", "Furniture Repair", "Cabinet", "Woodwork"],
    featured: false,
    packages: [
      { title: "Minor Repair Visit", price: 299, features: ["Door/Window Repair", "Hinge & Lock Fix", "Small Furniture Fix"] },
      { title: "Custom Furniture Package", price: 2499, features: ["Wardrobe Assembly", "Kitchen Cabinet Fitting", "Custom Shelving", "Bed Frame Repair", "Material Consultation"] }
    ],
    faqs: [
      { question: "Do you provide the wood/material?", answer: "We can source materials at additional cost, or you can provide your own." },
      { question: "How long does furniture assembly take?", answer: "Most standard assemblies take 2-4 hours depending on complexity." }
    ],
    reviews: [
      { userName: "Manoj Tiwari", rating: 4, comment: "Repaired my old wardrobe and it looks brand new now." }
    ],
    providers: [
      { name: "WoodCraft Masters", rating: 4.5, experience: "7 Years", location: "Patna", startingPrice: 299, image: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?q=80&w=2070&auto=format&fit=crop" }
    ]
  },
  {
    slug: "full-home-painting",
    name: "Full Home Painting",
    shortDescription: "Complete interior and exterior house painting with premium paints",
    fullDescription: "Transform your entire home with our complete interior and exterior painting service. Includes thorough surface preparation, putty application, primer coats, 2-3 coats of premium royal emulsion paint, ceiling touch-ups, door/window polish, and complete site cleanup.",
    categoryGroup: "Painting",
    thumbnail: "https://images.unsplash.com/photo-1589939705384-5185137a7f0f?q=80&w=2070&auto=format&fit=crop",
    bannerImage: "https://images.unsplash.com/photo-1589939705384-5185137a7f0f?q=80&w=2070&auto=format&fit=crop",
    gallery: [
      "https://images.unsplash.com/photo-1562259929-b4e1fd3aef09?q=80&w=2036&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1513694203232-719a280e022f?q=80&w=2069&auto=format&fit=crop"
    ],
    startingPrice: 14999,
    priceUnit: "per home",
    rating: 4.8,
    totalReviews: 128,
    experience: "10 Years",
    available: true,
    serviceMode: "AT_HOME",
    tags: ["Painting", "Full Home", "Interior", "Exterior"],
    featured: true,
    packages: [
      { title: "1 BHK Full Home Painting", price: 14999, features: ["Interior Walls + Ceilings", "Wall Putty & Primer", "2 Coats Premium Emulsion", "Deep Post-Paint Cleaning", "1 Year Service Warranty"] },
      { title: "2 BHK Full Home Painting", price: 24999, features: ["Complete 2 BHK Coverage", "Accent Feature Wall Included", "Anti-Fungal Ceiling Coat", "Free Color Consultation", "1 Year Service Warranty"] },
      { title: "3 BHK / Villa Painting", price: 39999, features: ["Complete 3 BHK Interior + Balconies", "2 Designer Accent Walls", "Wood Polish Doors & Windows", "Dustless Sanding Machine", "2 Year Warranty"] }
    ],
    faqs: [
      { question: "Do you supply paint and all materials?", answer: "Yes, we provide 100% genuine Asian Paints, Berger, or Dulux paints alongside all brushes, rollers, and masking tapes." },
      { question: "How long will a full home painting take?", answer: "A 2BHK typically takes 4-5 days, while a 3BHK takes 6-7 days with fast-drying premium paints." },
      { question: "Is floor and furniture covering included?", answer: "Yes, our team covers all furniture, floors, switches, and fixtures with protective plastic sheets before starting." }
    ],
    reviews: [
      { userName: "Sunil Verma", rating: 5, comment: "Top quality work! The painters were extremely polite, clean, and finished right on time." },
      { userName: "Ankita Bose", rating: 5, comment: "House looks completely brand new. Loved the smooth finish and clean cleanup afterwards." }
    ],
    providers: [
      { name: "ColorCraft Master Painters", rating: 4.9, experience: "10 Years", location: "Patna", startingPrice: 14999, image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=600&auto=format&fit=crop" }
    ]
  },
  {
    slug: "interior-wall-painting",
    name: "Interior Wall Painting",
    shortDescription: "Vibrant and smooth interior wall painting for rooms and halls",
    fullDescription: "Upgrade your living spaces with odorless, eco-friendly interior wall painting. We provide color shade consultation, wall crack repair, smooth plaster touch-ups, and stain-resistant satin/matte finishes.",
    categoryGroup: "Painting",
    thumbnail: "https://images.unsplash.com/photo-1562259929-b4e1fd3aef09?q=80&w=2036&auto=format&fit=crop",
    bannerImage: "https://images.unsplash.com/photo-1562259929-b4e1fd3aef09?q=80&w=2036&auto=format&fit=crop",
    gallery: [],
    startingPrice: 12,
    priceUnit: "per sq ft",
    rating: 4.7,
    totalReviews: 95,
    experience: "8 Years",
    available: true,
    serviceMode: "AT_HOME",
    tags: ["Interior", "Wall Paint", "Bedroom", "Living Room"],
    featured: false,
    packages: [
      { title: "Single Room Refresh", price: 2999, features: ["Single Bedroom Walls + Ceiling", "Crack Filling & Minor Putty", "2 Coats Washable Paint", "1 Day Execution"] },
      { title: "Living Room Accent Refresh", price: 5499, features: ["Full Hall/Living Room", "1 Royal Texture Wall", "Premium Sheen Finish", "Furniture Covering Included"] }
    ],
    faqs: [
      { question: "Is the paint washable?", answer: "Yes, we use washable luxury emulsion that allows you to easily wipe away stains." },
      { question: "Does the paint have a strong smell?", answer: "No, we use low-VOC, odorless paints that are safe for kids and pets." }
    ],
    reviews: [
      { userName: "Deepak Choudhary", rating: 5, comment: "The living room color transformed the ambiance completely. Great precision on the corners." }
    ],
    providers: [
      { name: "Apex Color Studios", rating: 4.8, experience: "8 Years", location: "Patna", startingPrice: 2999, image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=600&auto=format&fit=crop" }
    ]
  },
  {
    slug: "exterior-house-painting",
    name: "Exterior House Painting",
    shortDescription: "Weatherproof and UV-resistant exterior wall painting",
    fullDescription: "Shield your building exterior against heavy rain, intense heat, moss, and dust. Our exterior painting specialists apply anti-fungal primers and advanced silicon elastomeric coatings with up to 5-year weather protection warranty.",
    categoryGroup: "Painting",
    thumbnail: "https://images.unsplash.com/photo-1513694203232-719a280e022f?q=80&w=2069&auto=format&fit=crop",
    bannerImage: "https://images.unsplash.com/photo-1513694203232-719a280e022f?q=80&w=2069&auto=format&fit=crop",
    gallery: [],
    startingPrice: 18,
    priceUnit: "per sq ft",
    rating: 4.8,
    totalReviews: 82,
    experience: "9 Years",
    available: true,
    serviceMode: "AT_HOME",
    tags: ["Exterior", "Weatherproof", "Anti-Fungal", "Facade"],
    featured: false,
    packages: [
      { title: "Standard Exterior Coat", price: 18, features: ["Pressure Jet Wash", "Algae/Fungus Removal", "1 Coat Exterior Primer", "2 Coats Apex Paint"] },
      { title: "Ultima Weather Guard", price: 28, features: ["Complete Crack Seal Treatment", "Damp-Proof Base Coat", "2 Coats Ultima Protek", "5 Year Manufacturer Warranty"] }
    ],
    faqs: [
      { question: "Do you bring your own scaffolding / ladders?", answer: "Yes, all safety equipment, scaffolding, and safety ropes are provided by our crew." },
      { question: "How many years does exterior paint last?", answer: "Our premium exterior coatings last between 5 to 7 years with minimal fading." }
    ],
    reviews: [
      { userName: "Rajesh Khemka", rating: 5, comment: "Protected our building through monsoon with zero seepage. Very sturdy exterior work." }
    ],
    providers: [
      { name: "ProShield Exterior Painters", rating: 4.8, experience: "9 Years", location: "Patna", startingPrice: 18, image: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?q=80&w=600&auto=format&fit=crop" }
    ]
  },
  {
    slug: "waterproofing-wall-texture",
    name: "Waterproofing & Wall Texture",
    shortDescription: "Advanced damp-proof barrier coatings and designer texture walls",
    fullDescription: "Eliminate wall dampness, peeling paint, and ceiling leakages permanently with high-grade polymer waterproofing. We also create breathtaking modern 3D designer textures, metallic stencils, and marble finish walls.",
    categoryGroup: "Painting",
    thumbnail: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=2070&auto=format&fit=crop",
    bannerImage: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=2070&auto=format&fit=crop",
    gallery: [],
    startingPrice: 35,
    priceUnit: "per sq ft",
    rating: 4.9,
    totalReviews: 114,
    experience: "11 Years",
    available: true,
    serviceMode: "AT_HOME",
    tags: ["Waterproofing", "Texture", "Damp Proof", "Designer Wall"],
    featured: true,
    packages: [
      { title: "Damp-Proofing Solution", price: 35, features: ["Moisture Meter Scan", "Polymer Damp-Block Coating", "Efflorescence Salt Treatment", "Repaint Touch-up"] },
      { title: "Designer Texture Wall", price: 6999, features: ["1 Master Bedroom / Living Room Wall", "Metallic / Stucco / Linen Texture", "Dual-Tone Color Effect", "Protective Clear Topcoat"] }
    ],
    faqs: [
      { question: "Can you stop ongoing bathroom wall seepage?", answer: "Yes, our polymer injection and barrier coatings stop active moisture seepage at the root." },
      { question: "How long does a texture wall take?", answer: "Usually 1 to 2 days including base primer, texture embossing, and metallic glazing." }
    ],
    reviews: [
      { userName: "Priya Singh", rating: 5, comment: "The metallic texture wall in our drawing room is a showstopper. Everyone asks where we got it done!" }
    ],
    providers: [
      { name: "TextureArt & Waterproofing Co.", rating: 4.9, experience: "11 Years", location: "Patna", startingPrice: 35, image: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?q=80&w=600&auto=format&fit=crop" }
    ]
  },
  {
    slug: "painting",
    name: "Painting",
    shortDescription: "Professional interior and exterior home painting",
    fullDescription: "Transform your home with professional painting services — interior wall painting, exterior coatings, texture finishes, waterproofing, wood polish, and color consultation by experienced painters.",
    categoryGroup: "Painting",
    thumbnail: "https://images.unsplash.com/photo-1562259929-b4e1fd3aef09?q=80&w=2036&auto=format&fit=crop",
    bannerImage: "https://images.unsplash.com/photo-1562259929-b4e1fd3aef09?q=80&w=2036&auto=format&fit=crop",
    gallery: [],
    startingPrice: 12,
    priceUnit: "per sq ft",
    rating: 4.7,
    totalReviews: 98,
    experience: "8 Years",
    available: true,
    serviceMode: "AT_HOME",
    tags: ["Painting", "Interior", "Exterior", "Waterproofing"],
    featured: false,
    packages: [
      { title: "Single Room Painting", price: 2999, features: ["Wall Prep & Putty", "2 Coats Premium Paint", "Ceiling Touch-up", "Clean-up After Work"] },
      { title: "Full Home Makeover", price: 14999, features: ["Complete Interior Painting (up to 3BHK)", "Texture Wall Feature", "Waterproofing (Bathroom & Balcony)", "Wood Polish Doors", "Color Consultation"] }
    ],
    faqs: [
      { question: "Do you provide the paint?", answer: "Yes, we use premium brands like Asian Paints & Berger. You can also choose your own." },
      { question: "How many days does a full home take?", answer: "A standard 2BHK takes 4-6 days including drying time." }
    ],
    reviews: [
      { userName: "Priya Singh", rating: 5, comment: "Beautiful texture wall finish. The team was very neat and professional." }
    ],
    providers: [
      { name: "ColorPro Painters", rating: 4.7, experience: "8 Years", location: "Patna", startingPrice: 2999, image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=600&auto=format&fit=crop" }
    ]
  },
  // ── Construction & Interior Design (category added on main, 2026-10-05) ──
  // Large jobs are quoted after a paid site visit, so the bookable price is the visit/consultation.
  {
    slug: "home-construction-consultation",
    name: "Home Construction Consultation",
    shortDescription: "Site visit, budget estimate and plan for a new home or commercial building",
    fullDescription: "A civil engineer visits your plot, checks soil and access, and gives you a written estimate and timeline for end-to-end construction with quality materials and structural guarantees.",
    categoryGroup: "Construction & Interior Design",
    thumbnail: "https://images.unsplash.com/photo-1541888946425-d0fbb18615f8?q=80&w=2070&auto=format&fit=crop",
    bannerImage: "https://images.unsplash.com/photo-1541888946425-d0fbb18615f8?q=80&w=2070&auto=format&fit=crop",
    gallery: [],
    startingPrice: 999,
    priceUnit: "per visit",
    experience: "10 Years",
    available: true,
    serviceMode: "ON_SITE",
    tags: ["Construction", "New Home", "Civil", "Planning"],
    featured: false,
    packages: [
      { title: "Site Visit & Estimate", price: 999, features: ["Engineer site visit", "Written cost estimate", "Timeline plan"] }
    ],
    faqs: [
      { question: "Is the visit fee adjusted later?", answer: "Your provider will tell you during the visit whether it is adjusted against the final contract." }
    ],
  },
  {
    slug: "renovation-remodeling",
    name: "Renovation & Remodeling",
    shortDescription: "Kitchen, bathroom and full-home renovation with a site survey first",
    fullDescription: "Complete home transformation: kitchen remodels, bathroom revamps and structural restoration. Booking covers the survey and a detailed quote.",
    categoryGroup: "Construction & Interior Design",
    thumbnail: "https://images.unsplash.com/photo-1503387762-592deb58ef4e?q=80&w=2070&auto=format&fit=crop",
    bannerImage: "https://images.unsplash.com/photo-1503387762-592deb58ef4e?q=80&w=2070&auto=format&fit=crop",
    gallery: [],
    startingPrice: 499,
    priceUnit: "per visit",
    experience: "8 Years",
    available: true,
    serviceMode: "ON_SITE",
    tags: ["Construction", "Renovation", "Remodeling", "Kitchen", "Bathroom"],
    featured: false,
    packages: [
      { title: "Survey & Quote", price: 499, features: ["On-site survey", "Itemised quote", "Material options"] }
    ],
    faqs: [],
  },
  {
    slug: "interior-design-false-ceiling",
    name: "Interior Design & False Ceiling",
    shortDescription: "Modern interiors, custom woodwork, false ceilings and lighting",
    fullDescription: "Bespoke interiors, gypsum/POP false ceilings and ambient lighting. Booking covers a designer consultation and a mood board for your space.",
    categoryGroup: "Construction & Interior Design",
    thumbnail: "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?q=80&w=2070&auto=format&fit=crop",
    bannerImage: "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?q=80&w=2070&auto=format&fit=crop",
    gallery: [],
    startingPrice: 799,
    priceUnit: "per consultation",
    experience: "7 Years",
    available: true,
    serviceMode: "ON_SITE",
    tags: ["Construction", "Interior", "Interior Design", "False Ceiling", "Ceiling", "Lighting"],
    featured: false,
    packages: [
      { title: "Designer Consultation", price: 799, features: ["Home visit by a designer", "Mood board", "Budget estimate"] }
    ],
    faqs: [],
  },
  {
    slug: "2d-3d-design-planning",
    name: "2D/3D Design & Planning",
    shortDescription: "Floor plans, 3D elevations and approval-ready drawings",
    fullDescription: "Architectural floor plans, 3D elevation renders, structural drafting and municipal approval layouts, delivered digitally.",
    categoryGroup: "Construction & Interior Design",
    thumbnail: "https://images.unsplash.com/photo-1503387762-592deb58ef4e?q=80&w=2070&auto=format&fit=crop",
    bannerImage: "https://images.unsplash.com/photo-1503387762-592deb58ef4e?q=80&w=2070&auto=format&fit=crop",
    gallery: [],
    startingPrice: 2999,
    priceUnit: "per plan",
    experience: "9 Years",
    available: true,
    serviceMode: "REMOTE",
    tags: ["Construction", "Planning", "2D", "3D", "Architecture"],
    featured: false,
    packages: [
      { title: "2D Floor Plan", price: 2999, features: ["Up to 2 floors", "2 revisions"] },
      { title: "2D + 3D Elevation", price: 6999, features: ["Floor plans", "3D front elevation", "3 revisions"] }
    ],
    faqs: [],
  },
  {
    slug: "hair-styling-care",
    name: "Hair Styling & Care",
    shortDescription: "Expert hair styling, haircuts, and nourishing spa treatments at home",
    fullDescription: "Transform your look with certified hairstylists. Includes haircut, blow dry, deep conditioning hair spa, hair coloring, keratin, and smoothening treatments using premium salon products.",
    categoryGroup: "Home Salon & Beauty",
    thumbnail: "https://images.unsplash.com/photo-1562322140-8baeececf3df?q=80&w=2069&auto=format&fit=crop",
    bannerImage: "https://images.unsplash.com/photo-1562322140-8baeececf3df?q=80&w=2069&auto=format&fit=crop",
    gallery: [
      "https://images.unsplash.com/photo-1560066984-138dadb4c035?q=80&w=2070&auto=format&fit=crop"
    ],
    startingPrice: 499,
    priceUnit: "per service",
    rating: 4.9,
    totalReviews: 210,
    experience: "6 Years",
    available: true,
    serviceMode: "AT_HOME",
    tags: ["Haircut", "Hair Spa", "Hair Color", "Salon at Home"],
    featured: true,
    packages: [
      { title: "Haircut & Blow Dry", price: 499, features: ["Styling Consultation", "Precision Haircut", "Blow Dry Styling"] },
      { title: "Nourishing Hair Spa & Cut", price: 1299, features: ["Scalp Massage", "Deep Moisture Mask", "Steam Treatment", "Haircut & Blow Dry"] }
    ],
    faqs: [
      { question: "Do salon professionals bring their own products?", answer: "Yes, our beauty professionals carry complete single-use disposable kits and branded products." }
    ],
    reviews: [
      { userName: "Ananya Sharma", rating: 5, comment: "Super convenient and amazing haircut right at home!" }
    ],
    providers: [
      { name: "Glamour Home Salon", rating: 4.9, experience: "6 Years", location: "Patna", startingPrice: 499, image: "https://images.unsplash.com/photo-1560066984-138dadb4c035?q=80&w=2070&auto=format&fit=crop" }
    ]
  },
  {
    slug: "facial-cleanup",
    name: "Facial & Cleanup",
    shortDescription: "Glow & rejuvenation facials by expert beauticians",
    fullDescription: "Restore natural radiance with customized facials: O3+ Whitening, Lotus Herbal, Cheryl's Glow, and Deep Cleansing cleanups tailored for your skin type.",
    categoryGroup: "Home Salon & Beauty",
    thumbnail: "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?q=80&w=2070&auto=format&fit=crop",
    bannerImage: "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?q=80&w=2070&auto=format&fit=crop",
    gallery: [],
    startingPrice: 799,
    priceUnit: "per session",
    rating: 4.8,
    totalReviews: 175,
    experience: "5 Years",
    available: true,
    serviceMode: "AT_HOME",
    tags: ["Facial", "Cleanup", "Skincare", "Glow"],
    featured: true,
    packages: [
      { title: "Fruit Cleanup & De-Tan", price: 799, features: ["Face Scrub", "Steam & Blackhead Removal", "De-Tan Pack"] },
      { title: "O3+ Radiant Glow Facial", price: 1899, features: ["Skin Analysis", "O3+ D-Tan", "Micro-massage", "Vitamin C Serum", "Glow Mask"] }
    ],
    faqs: [
      { question: "How long does the facial session take?", answer: "A standard cleanup takes 45 mins while an advanced facial takes 75 mins." }
    ],
    reviews: [
      { userName: "Neha Gupta", rating: 5, comment: "My skin felt glowing immediately. Loved the massage!" }
    ],
    providers: [
      { name: "Beautico At Home", rating: 4.8, experience: "5 Years", location: "Patna", startingPrice: 799, image: "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?q=80&w=2070&auto=format&fit=crop" }
    ]
  },
  {
    slug: "bridal-party-makeup",
    name: "Bridal & Party Makeup",
    shortDescription: "HD Airbrush bridal makeup and party glam at your doorstep",
    fullDescription: "Look stunning on your special occasion with celebrity makeup artists. HD Bridal Makeup, Engagement Look, Saree Draping, and Hair Artistry.",
    categoryGroup: "Home Salon & Beauty",
    thumbnail: "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?q=80&w=2071&auto=format&fit=crop",
    bannerImage: "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?q=80&w=2071&auto=format&fit=crop",
    gallery: [],
    startingPrice: 2500,
    priceUnit: "per event",
    rating: 4.9,
    totalReviews: 140,
    experience: "8 Years",
    available: true,
    serviceMode: "AT_HOME",
    tags: ["Bridal Makeup", "Party Glam", "HD Makeup", "Airbrush"],
    featured: true,
    packages: [
      { title: "Party Glam Makeup", price: 2500, features: ["HD Face Makeup", "Hair Styling", "Saree/Dupatta Draping", "Eyelashes"] },
      { title: "Royal Bridal Airbrush Package", price: 12000, features: ["Airbrush HD Makeup", "Trial Session", "Bridal Hairstyle", "Jewelry & Outfit Draping", "Premium Lashes"] }
    ],
    faqs: [
      { question: "Do you offer makeup trial sessions?", answer: "Yes, trial sessions are included in premium bridal packages." }
    ],
    reviews: [
      { userName: "Pooja Roy", rating: 5, comment: "Flawless bridal makeup! Stayed fresh all night." }
    ],
    providers: [
      { name: "Aura Bridal Studio", rating: 4.9, experience: "8 Years", location: "Patna", startingPrice: 2500, image: "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?q=80&w=2071&auto=format&fit=crop" }
    ]
  },
  {
    slug: "manicure-pedicure",
    name: "Manicure & Pedicure",
    shortDescription: "Luxurious spa manicure & pedicure at home",
    fullDescription: "Pamper your hands and feet with relaxing spa manicure, foot reflexology massage, nail shaping, cuticle care, and gel polish.",
    categoryGroup: "Home Salon & Beauty",
    thumbnail: "https://images.unsplash.com/photo-1604654894610-df63bc536371?q=80&w=1974&auto=format&fit=crop",
    bannerImage: "https://images.unsplash.com/photo-1604654894610-df63bc536371?q=80&w=1974&auto=format&fit=crop",
    gallery: [],
    startingPrice: 699,
    priceUnit: "per session",
    rating: 4.7,
    totalReviews: 120,
    experience: "4 Years",
    available: true,
    serviceMode: "AT_HOME",
    tags: ["Manicure", "Pedicure", "Spa", "Nail Care"],
    featured: false,
    packages: [
      { title: "Classic Mani-Pedi Combo", price: 699, features: ["Soak & Scrub", "Nail Shaping", "Cuticle Care", "Massage & Polish"] },
      { title: "Ice Cream Spa Mani-Pedi", price: 1299, features: ["Aroma Soak", "Exfoliating Scrub", "Crème Mask", "Deep Reflexology Massage", "Gel Polish"] }
    ],
    faqs: [
      { question: "Is warm water required for Mani-Pedi?", answer: "Yes, the professional will use warm water from your home." }
    ],
    reviews: [
      { userName: "Simran Kaur", rating: 5, comment: "Very soothing foot massage and neat nail polish." }
    ],
    providers: [
      { name: "Urban Spa at Home", rating: 4.7, experience: "4 Years", location: "Patna", startingPrice: 699, image: "https://images.unsplash.com/photo-1604654894610-df63bc536371?q=80&w=1974&auto=format&fit=crop" }
    ]
  },
  {
    slug: "waxing-threading",
    name: "Waxing & Threading",
    shortDescription: "Hygienic RICA & Roll-On Waxing at home",
    fullDescription: "Gentle, pain-free waxing services using RICA and Liposoluble wax for full body, legs, arms, and underarms with threading.",
    categoryGroup: "Home Salon & Beauty",
    thumbnail: "https://images.unsplash.com/photo-1519415510236-718bdfcd89c8?q=80&w=2070&auto=format&fit=crop",
    bannerImage: "https://images.unsplash.com/photo-1519415510236-718bdfcd89c8?q=80&w=2070&auto=format&fit=crop",
    gallery: [],
    startingPrice: 399,
    priceUnit: "per session",
    rating: 4.8,
    totalReviews: 190,
    experience: "5 Years",
    available: true,
    serviceMode: "AT_HOME",
    tags: ["Waxing", "RICA Wax", "Threading", "Body Care"],
    featured: false,
    packages: [
      { title: "Full Arms + Full Legs Waxing", price: 599, features: ["RICA Peel-off Wax", "Pre-Wax Oil", "Post-Wax Gel Lotion"] },
      { title: "Full Body RICA Waxing Package", price: 1499, features: ["Full Arms", "Full Legs", "Underarms", "Full Back & Stomach", "Free Threading"] }
    ],
    faqs: [
      { question: "Is RICA wax suitable for sensitive skin?", answer: "Yes, RICA colophony-free wax is specially recommended for sensitive skin." }
    ],
    reviews: [
      { userName: "Ritu Verma", rating: 5, comment: "Painless RICA waxing experience at home. Highly recommend!" }
    ],
    providers: [
      { name: "Glamour Home Salon", rating: 4.8, experience: "5 Years", location: "Patna", startingPrice: 399, image: "https://images.unsplash.com/photo-1519415510236-718bdfcd89c8?q=80&w=2070&auto=format&fit=crop" }
    ]
  }
];

const seedData = async () => {
  assertSafeToSeed("seed/seedData.js");
  await connectDB();

  console.log("🧹 Cleaning catalog (seeded services & categories only; bookings, users, providers and provider-submitted services are never touched)...\n");

  // Provider-submitted services carry a provider; seeded catalog services don't.
  const deletedServices = await Service.deleteMany({ provider: { $exists: false } });
  const deletedCategories = await Category.deleteMany({});

  console.log(`   Removed ${deletedServices.deletedCount} services`);
  console.log(`   Removed ${deletedCategories.deletedCount} categories`);

  console.log("\n🌱 Seeding categories...\n");
  const seededCategories = await Category.insertMany(categoriesData);
  console.log(`   Seeded ${seededCategories.length} categories successfully!`);

  // Map category names to their ObjectIDs
  const categoryMap = {};
  seededCategories.forEach((cat) => {
    categoryMap[cat.name] = cat._id;
  });

  console.log("\n🌱 Seeding services...\n");
  const servicesToInsert = servicesData
    .filter((svc) => {
      if (categoryMap[svc.categoryGroup]) return true;
      console.warn(`⚠️ Skipping "${svc.name}": category group "${svc.categoryGroup}" is not seeded`);
      return false;
    })
    .map((svc) => {
      // Remove temporary categoryGroup field and add categoryObjectID
      const { categoryGroup, ...rest } = svc;
      return { ...rest, category: categoryMap[categoryGroup], categoryName: categoryGroup };
    });

  const seededServices = await Service.insertMany(servicesToInsert);
  console.log(`   Seeded ${seededServices.length} services successfully!`);

  // Default banners and coupons (dev only; the server no longer creates them at boot).
  await ensureDefaultBanners();
  await ensureDefaultCoupons();

  // Sample bookings used to be seeded onto the first real user/provider. Never do that:
  // create fixtures explicitly in a test instead.

  // NOTE: admin rights are never granted from ADMIN_EMAILS. Use scripts/grant-admin.mjs.

  console.log("\n🎉 Database seeded successfully! Live changes will now propagate.");
  
  process.exit(0);
};

seedData().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
