const User = require('../models/User');
const Shelter = require('../models/Shelter');
const Alert = require('../models/Alert');
const SOS = require('../models/SOS');
const MissingPerson = require('../models/MissingPerson');
const AidRequest = require('../models/AidRequest');
const Campaign = require('../models/Campaign');
const Donation = require('../models/Donation');
const RescueTask = require('../models/RescueTask');
const Notification = require('../models/Notification');

const seedIfEmpty = async () => {
  const existingAdmin = await User.findOne({ email: 'admin@rescuenet.org' });
  if (existingAdmin) return;

  console.log('Seeding RescueNet sample data...');

  const admin = await User.create({
    name: 'Dr. Kavitha Rajan',
    email: 'admin@rescuenet.org',
    password: 'password123',
    role: 'admin',
    phone: '+91 98400 10001',
    address: 'State Emergency Operations Center, Chennai',
    isVerified: true,
  });

  const citizen1 = await User.create({
    name: 'Arjun Kumar',
    email: 'citizen@rescuenet.org',
    password: 'password123',
    role: 'citizen',
    phone: '+91 98401 22334',
    address: 'Velachery, Chennai',
    location: { lat: 12.9815, lng: 80.2180, address: 'Velachery, Chennai' },
    isVerified: true,
  });

  const citizen2 = await User.create({
    name: 'Meenakshi Sundaram',
    email: 'meenakshi@rescuenet.org',
    password: 'password123',
    role: 'citizen',
    phone: '+91 98402 33445',
    address: 'Adyar, Chennai',
    location: { lat: 13.0012, lng: 80.2565, address: 'Adyar, Chennai' },
    isVerified: true,
  });

  const volunteer1 = await User.create({
    name: 'Vikram Selvam',
    email: 'volunteer@rescuenet.org',
    password: 'password123',
    role: 'volunteer',
    phone: '+91 98403 44556',
    address: 'T. Nagar, Chennai',
    skills: ['Swift Water Rescue', 'First Aid', 'CPR'],
    availability: 'available',
    isVerified: true,
  });

  const volunteer2 = await User.create({
    name: 'Priya Dharshini',
    email: 'priya.vol@rescuenet.org',
    password: 'password123',
    role: 'volunteer',
    phone: '+91 98404 55667',
    address: 'Anna Nagar, Chennai',
    skills: ['Medical Triage', 'Logistics', 'Tamil & English'],
    availability: 'available',
    isVerified: true,
  });

  const ngo1 = await User.create({
    name: 'Suresh Babu',
    email: 'ngo@rescuenet.org',
    password: 'password123',
    role: 'ngo',
    organizationName: 'CareIndia Disaster Relief Foundation',
    registrationNumber: 'NGO-TN-2021-8842',
    description: 'Rapid emergency food, clean water, and medical relief across Tamil Nadu.',
    phone: '+91 98405 66778',
    address: 'Mylapore, Chennai',
    isVerified: true,
  });

  const shelters = await Shelter.insertMany([
    {
      name: 'Velachery Government High School Relief Camp',
      address: '100 Feet Bypass Road, Velachery, Chennai',
      location: { lat: 12.9784, lng: 80.2209 },
      contactNumber: '+91 44 2243 1100',
      capacity: 350,
      availableBeds: 120,
      facilities: ['Drinking Water', 'Hot Meals', 'Medical Aid', 'Power Backup', 'Blankets'],
      status: 'Open',
      isVerified: true,
      managedBy: admin._id,
    },
    {
      name: 'Adyar Community Hall Emergency Shelter',
      address: 'LB Road, Adyar, Chennai',
      location: { lat: 13.0067, lng: 80.2543 },
      contactNumber: '+91 44 2441 2200',
      capacity: 220,
      availableBeds: 45,
      facilities: ['Drinking Water', 'First Aid', 'Sanitation', 'Women & Child Safe Zone'],
      status: 'Open',
      isVerified: true,
      managedBy: admin._id,
    },
    {
      name: 'Anna Nagar Indoor Stadium Shelter',
      address: '2nd Avenue, Anna Nagar, Chennai',
      location: { lat: 13.0850, lng: 80.2101 },
      contactNumber: '+91 44 2626 3300',
      capacity: 500,
      availableBeds: 260,
      facilities: ['Drinking Water', 'Hot Meals', 'Medical Clinic', 'Charging Stations', 'Wi-Fi'],
      status: 'Open',
      isVerified: true,
      managedBy: admin._id,
    },
  ]);

  await Alert.insertMany([
    {
      disasterType: 'Flood',
      title: 'Severe Urban Flooding Warning – South Chennai',
      titleTa: 'கடும் நகர்ப்புற வெள்ள எச்சரிக்கை – தென் சென்னை',
      titleHi: 'गंभीर शहरी बाढ़ चेतावनी – दक्षिण चेन्नई',
      description: 'Heavy rainfall has caused waterlogging in low-lying areas of Velachery and Pallikaranai. Move to higher ground or nearest relief shelter.',
      descriptionTa: 'வேளச்சேரி மற்றும் பள்ளிக்கரணை தாழ்வான பகுதிகளில் கனமழை காரணமாக வெள்ளம் ஏற்பட்டுள்ளது. பாதுகாப்பான முகாம்களுக்குச் செல்லவும்.',
      descriptionHi: 'भारी बारिश के कारण वेलाचेरी और पल्लिकरनई के निचले इलाकों में जलभराव हो गया है। ऊंचे स्थान या निकटतम राहत शिविर में जाएं।',
      affectedArea: 'Velachery, Pallikaranai, Madipakkam',
      location: { lat: 12.9792, lng: 80.2185 },
      severity: 'Critical',
      isActive: true,
      createdBy: admin._id,
    },
    {
      disasterType: 'Cyclone',
      title: 'Coastal Cyclone Advisory – Bay of Bengal',
      titleTa: 'கடலோர புயல் எச்சரிக்கை – வங்காள விரிகுடா',
      titleHi: 'तटीय चक्रवात सलाह – बंगाल की खाड़ी',
      description: 'High-speed winds expected along coastal belts over the next 24 hours. Fishermen and coastal residents advised to stay indoors.',
      descriptionTa: 'அடுத்த 24 மணி நேரத்தில் கடலோரப் பகுதிகளில் பலத்த காற்று வீசக்கூடும். பொதுமக்கள் பாதுகாப்பாக இருக்கவும்.',
      descriptionHi: 'अगले 24 घंटों में तटीय क्षेत्रों में तेज हवाएं चलने की संभावना है। मछुआरों और तटीय निवासियों को घर के अंदर रहने की सलाह दी जाती है।',
      affectedArea: 'Marina, Besant Nagar, Ennore Coast',
      location: { lat: 13.0500, lng: 80.2824 },
      severity: 'High',
      isActive: true,
      createdBy: admin._id,
    },
  ]);

  const sos1 = await SOS.create({
    citizen: citizen1._id,
    emergencyType: 'Flood Rescue',
    description: 'Water entered ground floor; 4 family members including elderly person need boat evacuation.',
    contactNumber: '+91 98401 22334',
    location: { lat: 12.9755, lng: 80.2212, address: 'Tansi Nagar, Velachery, Chennai' },
    priority: 'Critical',
    status: 'Assigned',
    assignedTo: volunteer1._id,
    assignedRole: 'volunteer',
  });

  await SOS.create({
    citizen: citizen2._id,
    emergencyType: 'Medical',
    description: 'Diabetic patient stranded without insulin and clean drinking water.',
    contactNumber: '+91 98402 33445',
    location: { lat: 13.0033, lng: 80.2580, address: 'Gandhi Nagar, Adyar, Chennai' },
    priority: 'High',
    status: 'Pending',
  });

  await RescueTask.create({
    title: 'SOS Response: Flood Rescue – Tansi Nagar',
    description: 'Evacuate 4 stranded family members to Velachery Government High School Relief Camp.',
    priority: 'Critical',
    assignedVolunteer: volunteer1._id,
    assignedBy: admin._id,
    relatedSOS: sos1._id,
    location: { lat: 12.9755, lng: 80.2212, address: 'Tansi Nagar, Velachery, Chennai' },
    status: 'In Progress',
    progressNotes: 'Rescue boat dispatched, 10 mins from location.',
  });

  await MissingPerson.insertMany([
    {
      reportedBy: citizen1._id,
      name: 'Raghavan Nair',
      age: 68,
      gender: 'Male',
      lastSeenLocation: 'Velachery Bus Stand',
      location: { lat: 12.9798, lng: 80.2215 },
      lastSeenDate: new Date(Date.now() - 86400000),
      description: 'Wearing white cotton shirt and grey trousers. Speaks Tamil and Malayalam.',
      contactNumber: '+91 98401 22334',
      status: 'Missing',
      isVerified: true,
    },
    {
      reportedBy: citizen2._id,
      name: 'Ananya Krishnan',
      age: 11,
      gender: 'Female',
      lastSeenLocation: 'Adyar Signal',
      location: { lat: 13.0055, lng: 80.2572 },
      lastSeenDate: new Date(Date.now() - 43200000),
      description: 'Blue school backpack, yellow raincoat.',
      contactNumber: '+91 98402 33445',
      status: 'Found',
      isVerified: true,
    },
  ]);

  await AidRequest.insertMany([
    {
      citizen: citizen1._id,
      category: 'Food',
      quantity: '25 Hot Meal Packets',
      description: 'Stranded families near Velachery MRTS need dinner food packets and baby food.',
      location: { lat: 12.9815, lng: 80.2180, address: 'Velachery Main Road, Chennai' },
      urgency: 'High',
      targetAudience: 'Both',
      status: 'Pending',
      workMode: 'unassigned',
      aiAnalysis: {
        priorityScore: 76,
        recommendedUrgency: 'High',
        estimatedVolunteersNeeded: 2,
        suggestedKit: ['Ready-to-eat Meal Packets', 'Dry Rations (Rice/Dal)', 'Oral Rehydration Salts (ORS)'],
        triageSummary: 'High priority food supply request for stranded households.',
        pythonPowered: true,
      },
    },
    {
      citizen: citizen2._id,
      category: 'Clothing',
      quantity: '12 Blanket & Dry Clothes Sets',
      description: 'Elderly and children need warm dry clothes and blankets after house flooding.',
      location: { lat: 13.0012, lng: 80.2565, address: 'Gandhi Nagar, Adyar, Chennai' },
      urgency: 'High',
      targetAudience: 'Both',
      status: 'Pending',
      workMode: 'unassigned',
      aiAnalysis: {
        priorityScore: 71,
        recommendedUrgency: 'High',
        estimatedVolunteersNeeded: 2,
        suggestedKit: ['Thermal Blankets', 'Dry Cotton Clothing Sets', 'Raincoats / Tarpaulins'],
        triageSummary: 'High priority clothing & warmth kit for flood-affected family.',
        pythonPowered: true,
      },
    },
    {
      citizen: citizen1._id,
      category: 'Shelter',
      quantity: 'Temporary Shelter for 6 People',
      description: 'Ground floor flooded; need immediate shelter accommodation and sleeping mats.',
      location: { lat: 12.9752, lng: 80.2238, address: 'Vijayanagar, Velachery, Chennai' },
      urgency: 'Critical',
      targetAudience: 'NGO',
      status: 'Assigned',
      workMode: 'ngo_direct',
      assignedTo: ngo1._id,
      aiAnalysis: {
        priorityScore: 91,
        recommendedUrgency: 'Critical',
        estimatedVolunteersNeeded: 3,
        suggestedKit: ['Emergency Shelter Bed Allocation', 'Waterproof Tarpaulin Sheet', 'Sleeping Mats'],
        triageSummary: 'Critical shelter relocation request.',
        pythonPowered: true,
      },
    },
    {
      citizen: citizen2._id,
      category: 'Medicine',
      quantity: '3 First Aid & Insulin Kits',
      description: 'Urgent medical supplies for elderly residents.',
      location: { lat: 13.0082, lng: 80.2512, address: 'Kasturba Nagar, Adyar, Chennai' },
      urgency: 'Critical',
      targetAudience: 'Volunteer',
      status: 'Pending',
      workMode: 'unassigned',
      aiAnalysis: {
        priorityScore: 94,
        recommendedUrgency: 'Critical',
        estimatedVolunteersNeeded: 2,
        suggestedKit: ['First Aid Trauma Kit', 'Essential Prescriptions / Insulin', 'Antiseptic & Bandages'],
        triageSummary: 'Critical medical supply dispatch required.',
        pythonPowered: true,
      },
    },
  ]);

  const campaign1 = await Campaign.create({
    ngo: ngo1._id,
    title: 'Operation Chennai Flood Relief 2026',
    description: 'Providing 5,000 hot meals, clean water cans, and dry ration kits across South Chennai relief camps.',
    location: 'Velachery & Pallikaranai, Chennai',
    requiredResources: ['Dry Rations', 'Water Cans', 'Tarpaulins', 'Medical Kits'],
    targetAmount: 500000,
    raisedAmount: 325000,
    endDate: new Date(Date.now() + 14 * 86400000),
    volunteers: [volunteer1._id, volunteer2._id],
    status: 'Active',
  });

  await Donation.insertMany([
    {
      recordedBy: ngo1._id,
      campaign: campaign1._id,
      donorName: 'TechCorp India CSR',
      donationType: 'Monetary',
      amount: 250000,
      quantity: '250000 INR',
      distributionLocation: 'Velachery Relief Hub',
      status: 'Available',
    },
    {
      recordedBy: ngo1._id,
      campaign: campaign1._id,
      donorName: 'Chennai Citizens Collective',
      donationType: 'Food',
      amount: 0,
      quantity: '800 Meal Packets',
      distributionLocation: shelters[0].name,
      status: 'Distributed',
    },
    {
      recordedBy: ngo1._id,
      campaign: campaign1._id,
      donorName: 'Apollo Medical Trust',
      donationType: 'Medicine',
      amount: 0,
      quantity: '150 Emergency Kits',
      distributionLocation: shelters[1].name,
      status: 'Partially Distributed',
    },
  ]);

  await Notification.create({
    recipientRole: 'all',
    type: 'alert',
    title: 'RescueNet Live Coordination Active',
    message: 'Emergency shelters in Velachery, Adyar, and Anna Nagar are open and accepting evacuees.',
  });

  console.log('Sample data seeded successfully.');
};

// Allow standalone execution: node utils/seedData.js
if (require.main === module) {
  require('dotenv').config();
  const { connectDB } = require('../config/db');
  connectDB()
    .then(() => seedIfEmpty())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { seedIfEmpty };
