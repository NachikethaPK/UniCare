import bcrypt from "bcryptjs";
import User from "../models/User.js";
import Appointment from "../models/Appointment.js";
import HealthRecord from "../models/HealthRecord.js";
import Pet from "../models/Pet.js";
import PetVaccination from "../models/PetVaccination.js";
import PetRecord from "../models/PetRecord.js";
import PetAppointment from "../models/PetAppointment.js";
import PatientHistory from "../models/PatientHistory.js";
import BloodDonor from "../models/BloodDonor.js";
import BloodRequest from "../models/BloodRequest.js";

const DEMO_USERS = [
  {
    name: "Site Owner & Developer",
    email: "admin@unicare.health",
    password: "adminpassword123",
    role: "admin",
  },
  {
    name: "Chandrika Sharma",
    email: "chandrika@example.com",
    password: "password123",
    role: "patient",
  },
  {
    name: "Apollo Multispeciality Hospital",
    email: "apollo@hospital.unicare",
    password: "password123",
    role: "hospital",
    hospitalDetails: {
      licenseNo: "NABH-KA-2023-881",
      address: "154/11, Bannerghatta Main Rd, Bengaluru",
      city: "Bangalore",
      lat: 12.8932,
      lng: 77.5975,
      phone: "+91 80 2630 4050",
      emergencyContact: "+91 80 2630 4055",
    },
  },
  {
    name: "Manipal Hospital",
    email: "manipal@hospital.unicare",
    password: "password123",
    role: "hospital",
    hospitalDetails: {
      licenseNo: "NABH-KA-2021-420",
      address: "98, HAL Old Airport Rd, Kodihalli, Bengaluru",
      city: "Bangalore",
      lat: 12.9592,
      lng: 77.6496,
      phone: "+91 80 2502 4444",
      emergencyContact: "+91 80 2502 4455",
    },
  },
  {
    name: "Fortis Hospital",
    email: "fortis@hospital.unicare",
    password: "password123",
    role: "hospital",
    hospitalDetails: {
      licenseNo: "NABH-KA-2022-109",
      address: "14, Cunningham Rd, Vasanth Nagar, Bengaluru",
      city: "Bangalore",
      lat: 12.9866,
      lng: 77.5982,
      phone: "+91 80 4199 4444",
      emergencyContact: "+91 80 4199 4400",
    },
  },
  {
    name: "Dr. Ananya Rao",
    email: "ananya.rao@hospital.unicare",
    password: "password123",
    role: "doctor",
    doctorDetails: {
      speciality: "Cardiologist",
      experience: "12 Years",
      qualification: "MBBS, MD (Cardiology), FACC",
      hospital: "UniCare Multispeciality Cardiac Wing",
      registrationNumber: "KMC-48291",
      phone: "+91 98765 43210",
    },
  },
  {
    name: "Dr. Vivek Sharma",
    email: "vivek.sharma@hospital.unicare",
    password: "password123",
    role: "doctor",
    doctorDetails: {
      speciality: "Dermatologist",
      experience: "9 Years",
      qualification: "MBBS, DVD, MD (Dermatology)",
      hospital: "UniCare Advanced Dermatology Clinic",
      registrationNumber: "KMC-61045",
      phone: "+91 98765 43211",
    },
  },
  {
    name: "Dr. Sneha Kapoor",
    email: "sneha.kapoor@hospital.unicare",
    password: "password123",
    role: "doctor",
    doctorDetails: {
      speciality: "Neurologist",
      experience: "15 Years",
      qualification: "MBBS, MD (Medicine), DM (Neurology)",
      hospital: "UniCare Institute of Neurosciences",
      registrationNumber: "KMC-32984",
      phone: "+91 98765 43212",
    },
  },
];

export async function seedDemoData() {
  if (process.env.SEED_DEMO_DATA === "false") {
    return;
  }
  try {
    const userMap = {};
    let chandrikaNewlyCreated = false;

    for (const demo of DEMO_USERS) {
      let existing = await User.findOne({ email: demo.email });
      if (!existing) {
        const hashedPassword = await bcrypt.hash(demo.password, 10);
        existing = await User.create({
          ...demo,
          password: hashedPassword,
        });
        if (demo.email === "chandrika@example.com") {
          chandrikaNewlyCreated = true;
        }
      }
      userMap[demo.email] = existing;
    }

    const chandrika = userMap["chandrika@example.com"];
    const drAnanya = userMap["ananya.rao@hospital.unicare"];
    const drVivek = userMap["vivek.sharma@hospital.unicare"];
    const todayStr = new Date().toISOString().split("T")[0];

    // Seed Chandrika's demo appointments, records, and pets only when newly created (or completely empty)
    if (chandrika && chandrikaNewlyCreated) {
      const appCount = await Appointment.countDocuments({ user: chandrika._id });
      if (appCount === 0) {
        await Appointment.insertMany([
          {
            user: chandrika._id,
            doctor: "Dr. Ananya Rao",
            doctorEmail: "ananya.rao@hospital.unicare",
            patientName: "Chandrika Sharma",
            patientEmail: "chandrika@example.com",
            speciality: "Cardiologist",
            date: todayStr,
            time: "10:30 AM",
            status: "Upcoming",
            symptoms: "Routine heart checkup and blood pressure monitoring",
          },
          {
            user: chandrika._id,
            doctor: "Dr. Vivek Sharma",
            doctorEmail: "vivek.sharma@hospital.unicare",
            patientName: "Chandrika Sharma",
            patientEmail: "chandrika@example.com",
            speciality: "Dermatologist",
            date: "2026-12-18",
            time: "03:00 PM",
            status: "Upcoming",
            symptoms: "Skin allergy assessment",
          },
          {
            user: chandrika._id,
            doctor: "Dr. Sneha Kapoor",
            doctorEmail: "sneha.kapoor@hospital.unicare",
            patientName: "Chandrika Sharma",
            patientEmail: "chandrika@example.com",
            speciality: "Neurologist",
            date: "2026-07-20",
            time: "11:00 AM",
            status: "Completed",
            symptoms: "Migraine follow-up",
          },
        ]);
      }

      const recCount = await HealthRecord.countDocuments({ user: chandrika._id });
      if (recCount === 0) {
        await HealthRecord.insertMany([
          {
            user: chandrika._id,
            title: "Complete Blood Count (CBC)",
            category: "Lab Reports",
            date: "2026-07-10",
            doctor: "Dr. Ananya Rao",
            tags: ["Lab Reports", "Pathology", "Blood Panel"],
            fileName: "CBC_Report_July2026.pdf",
            fileUrl: "#",
          },
          {
            user: chandrika._id,
            title: "Amoxicillin 500mg Prescription",
            category: "Prescriptions",
            date: "2026-06-15",
            doctor: "Dr. Vivek Sharma",
            tags: ["Prescriptions", "Medication", "Antibiotics"],
            fileName: "Prescription_Amoxicillin.pdf",
            fileUrl: "#",
          },
          {
            user: chandrika._id,
            title: "Chest X-Ray Scan",
            category: "Scan Reports",
            date: "2026-05-02",
            doctor: "Dr. Rajesh Kumar",
            tags: ["Scan Reports", "Imaging", "Radiology", "X-Ray"],
            fileName: "Chest_XRay.pdf",
            fileUrl: "#",
          },
        ]);
      }

      const petCount = await Pet.countDocuments({ user: chandrika._id });
      if (petCount === 0) {
        const bruno = await Pet.create({
          user: chandrika._id,
          name: "Bruno",
          species: "Dog",
          breed: "Labrador Retriever",
          age: "3 Years",
          owner: "Chandrika Sharma",
        });
        const coco = await Pet.create({
          user: chandrika._id,
          name: "Coco",
          species: "Cat",
          breed: "Persian Cat",
          age: "2 Years",
          owner: "Chandrika Sharma",
        });

        await PetVaccination.insertMany([
          {
            pet: bruno._id,
            name: "Rabies Vaccine",
            date: "2026-01-15",
            nextDue: "2027-01-15",
            reminder: "Active",
          },
          {
            pet: coco._id,
            name: "FVRCP Vaccine",
            date: "2026-03-20",
            nextDue: "2027-03-20",
            reminder: "Active",
          },
        ]);

        await PetRecord.insertMany([
          {
            user: chandrika._id,
            pet: bruno._id,
            title: "Annual Rabies Immunization Certificate",
            category: "Vaccination History",
            date: "2026-06-18",
            veterinarian: "Dr. Rajesh Vet Clinic",
            tags: ["Vaccination", "Rabies", "Booster"],
            fileName: "Bruno_Rabies_Cert_2026.pdf",
            fileUrl: "#",
            fileType: "application/pdf",
          },
          {
            user: chandrika._id,
            pet: coco._id,
            title: "Comprehensive Feline Blood Chemistry & Renal Panel",
            category: "Lab Reports",
            date: "2026-01-30",
            veterinarian: "Idexx Bio-Diagnostic Vet Lab",
            tags: ["Lab Reports", "Blood Panel", "Pathology"],
            fileName: "Coco_Renal_Panel_Jan2026.pdf",
            fileUrl: "#",
            fileType: "application/pdf",
          },
        ]);

        await PetAppointment.create({
          user: chandrika._id,
          pet: bruno._id,
          veterinarian: "Dr. Rajesh Vet Clinic",
          date: "2026-12-20",
          time: "10:00 AM",
          reason: "Annual Wellness Checkup",
          reminderEnabled: true,
          reminderTime: "1 day before",
        });
      }
    }

    // Seed PatientHistory if completely empty
    const historyCount = await PatientHistory.countDocuments();
    if (historyCount === 0 && drAnanya && drVivek) {
      await PatientHistory.insertMany([
        {
          patientName: "Chandrika Sharma",
          patientEmail: "chandrika@example.com",
          patientPhone: "+91 98765 12345",
          doctor: "Dr. Ananya Rao",
          doctorEmail: "ananya.rao@hospital.unicare",
          doctorId: drAnanya._id,
          date: "2026-11-10",
          time: "10:30 AM",
          speciality: "Cardiologist",
          diagnosis: "Stage 1 Essential Hypertension",
          symptoms: "Mild exertion fatigue, morning headaches, BP 142/92 mmHg",
          clinicalNotes:
            "Patient instructed on low-sodium dietary protocol (DASH diet) and 30-minute daily cardio walk. Echocardiogram normal. Recheck in 3 weeks.",
          prescription:
            "Amlodipine 5mg OD (morning) x 30 days\nTelmisartan 20mg OD (night) x 30 days",
          vitals: {
            bp: "142/92 mmHg",
            heartRate: "78 bpm",
            temperature: "98.4 °F",
            spo2: "99%",
            weight: "64 kg",
          },
          followUpDate: "2026-12-21",
        },
        {
          patientName: "Pooja Hegde",
          patientEmail: "pooja.h@example.com",
          patientPhone: "+91 97400 44321",
          doctor: "Dr. Vivek Sharma",
          doctorEmail: "vivek.sharma@hospital.unicare",
          doctorId: drVivek._id,
          date: "2026-11-12",
          time: "11:45 AM",
          speciality: "Dermatologist",
          diagnosis: "Acute Contact Dermatitis & Xerosis",
          symptoms:
            "Erythematous pruritic macules on bilateral forearms after using chemical detergent",
          clinicalNotes:
            "Skin patch testing recommended if flares recur. Advised hypoallergenic ceramide moisturizer application within 3 minutes post-shower.",
          prescription:
            "Mometasone Furoate 0.1% topical cream BD x 7 days\nLevocetirizine 5mg OD at night x 10 days",
          vitals: {
            bp: "118/76 mmHg",
            heartRate: "72 bpm",
            temperature: "98.6 °F",
            spo2: "100%",
            weight: "58 kg",
          },
          followUpDate: "2026-12-25",
        },
      ]);
    }

    // Seed initial BloodRequest if completely empty
    const reqCount = await BloodRequest.countDocuments();
    if (reqCount === 0 && userMap["apollo@hospital.unicare"]) {
      const apollo = userMap["apollo@hospital.unicare"];
      await BloodRequest.insertMany([
        {
          user: apollo._id,
          hospitalId: apollo._id.toString(),
          hospitalName: apollo.name,
          hospitalAddress: apollo.hospitalDetails.address,
          lat: apollo.hospitalDetails.lat,
          lng: apollo.hospitalDetails.lng,
          patient: "Ramesh Rao",
          bloodGroup: "O-",
          unitsNeeded: 2,
          urgency: "Critical",
          department: "Cardiac ICU Ward",
          contact: apollo.hospitalDetails.emergencyContact,
          location: "Bangalore",
          status: "Pending",
          postedByRole: "hospital",
        },
      ]);
    }

    // Seed initial BloodDonor if completely empty
    const donorCount = await BloodDonor.countDocuments();
    if (donorCount === 0 && chandrika) {
      await BloodDonor.create({
        user: chandrika._id,
        name: "Rahul Verma",
        bloodGroup: "B+",
        location: "Indiranagar, Bangalore",
        phone: "+91 98765 43210",
        availability: "Available",
      });
    }
  } catch (err) {
    console.warn("[Seed Demo Data Notice]:", err.message);
  }
}
