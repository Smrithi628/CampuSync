/**
 * Seed data — preloads demo users + events across all streams.
 * Runs only once (guarded by isSeeded).
 */
import {
  isSeeded,
  markSeeded,
  seedUsers,
  seedEvents,
  upsertWallet,
  User,
  Event,
} from "./storage";

const STREAMS = ["CSE", "ECE", "EEE", "Mechanical", "Civil", "Biotechnology"];

function makeId(prefix: string, n: number): string {
  return `${prefix}_seed_${n}`;
}

// Helper: date offset from today
function daysFromNow(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(10, 0, 0, 0);
  return d.toISOString();
}

function monthFromNow(months: number, day: number = 15): string {
  const d = new Date();
  d.setMonth(d.getMonth() + months, day);
  d.setHours(10, 0, 0, 0);
  return d.toISOString();
}

export async function seedDatabase(): Promise<void> {
  if (await isSeeded()) return;

  // ── Users ──────────────────────────────────────────────────────────────────
  const users: User[] = [
    {
      id: "admin_1",
      fullName: "Dr. Priya Sharma",
      email: "admin@college.edu",
      password: "admin123",
      role: "admin",
      stream: "Administration",
      createdAt: new Date().toISOString(),
    },
    {
      id: "admin_2",
      fullName: "Prof. Arun Kumar",
      email: "admin2@college.edu",
      password: "admin123",
      role: "admin",
      stream: "Administration",
      createdAt: new Date().toISOString(),
    },
    {
      id: "student_1",
      fullName: "Rahul Verma",
      email: "rahul@student.edu",
      password: "student123",
      role: "student",
      stream: "CSE",
      createdAt: new Date().toISOString(),
    },
    {
      id: "student_2",
      fullName: "Sneha Patel",
      email: "sneha@student.edu",
      password: "student123",
      role: "student",
      stream: "ECE",
      createdAt: new Date().toISOString(),
    },
    {
      id: "student_3",
      fullName: "Arjun Singh",
      email: "arjun@student.edu",
      password: "student123",
      role: "student",
      stream: "Mechanical",
      createdAt: new Date().toISOString(),
    },
  ];

  // ── Events ─────────────────────────────────────────────────────────────────
  const events: Event[] = [
    // CSE
    {
      id: "evt_cse_1", title: "TechFest 2025", stream: "CSE",
      description: "Annual technical festival with hackathons, coding contests, and workshops from top tech companies.",
      date: daysFromNow(20), fee: 150, createdBy: "admin_1", createdAt: new Date().toISOString(),maxRegistrations: 100,
    },
    {
      id: "evt_cse_2", title: "AI/ML Workshop", stream: "CSE",
      description: "Hands-on workshop covering machine learning fundamentals, neural networks, and real-world AI applications.",
      date: daysFromNow(35), fee: 200, createdBy: "admin_1", createdAt: new Date().toISOString(),maxRegistrations: 100,
    },
    {
      id: "evt_cse_3", title: "Code Sprint 24H", stream: "CSE",
      description: "24-hour competitive coding marathon. Solo or team of 2. Top 3 teams win prizes.",
      date: daysFromNow(50), fee: 100, createdBy: "admin_1", createdAt: new Date().toISOString(),maxRegistrations: 100,
    },
    {
      id: "evt_cse_4", title: "Web Dev Bootcamp", stream: "CSE",
      description: "Full-stack web development bootcamp covering React, Node.js, and cloud deployment.",
      date: monthFromNow(2, 10), fee: 250, createdBy: "admin_1", createdAt: new Date().toISOString(),maxRegistrations: 100,
    },
    {
      id: "evt_cse_5", title: "Cybersecurity Summit", stream: "CSE",
      description: "Industry experts discuss latest cybersecurity threats, ethical hacking, and secure coding practices.",
      date: monthFromNow(3, 5), fee: 175, createdBy: "admin_1", createdAt: new Date().toISOString(),maxRegistrations: 100,
    },
    {
      id: "evt_cse_6", title: "Cloud Computing Expo", stream: "CSE",
      description: "Explore AWS, Azure, GCP. Live demos, certifications workshop, and industry networking.",
      date: monthFromNow(4, 20), fee: 200, createdBy: "admin_1", createdAt: new Date().toISOString(),maxRegistrations: 100,
    },
    // ECE
    {
      id: "evt_ece_1", title: "Circuit Design Challenge", stream: "ECE",
      description: "Design the most efficient circuit to solve given problem statements. Individual & team categories.",
      date: daysFromNow(25), fee: 120, createdBy: "admin_1", createdAt: new Date().toISOString(),maxRegistrations: 100,
    },
    {
      id: "evt_ece_2", title: "IoT Innovation Fair", stream: "ECE",
      description: "Showcase IoT projects. Best project wins a sponsored trip to a tech conference.",
      date: daysFromNow(45), fee: 180, createdBy: "admin_1", createdAt: new Date().toISOString(),maxRegistrations: 100,
    },
    {
      id: "evt_ece_3", title: "Embedded Systems Workshop", stream: "ECE",
      description: "Hands-on with Arduino, Raspberry Pi, and real-time OS. Build a working prototype.",
      date: monthFromNow(2, 18), fee: 220, createdBy: "admin_1", createdAt: new Date().toISOString(),maxRegistrations: 100,
    },
    {
      id: "evt_ece_4", title: "5G & Beyond Seminar", stream: "ECE",
      description: "Industry talk on 5G networks, millimeter wave tech, and future of wireless communications.",
      date: monthFromNow(3, 25), fee: 100, createdBy: "admin_1", createdAt: new Date().toISOString(),maxRegistrations: 100,
    },
    {
      id: "evt_ece_5", title: "VLSI Design Boot Camp", stream: "ECE",
      description: "Learn Verilog, FPGA programming, and chip design fundamentals with hands-on labs.",
      date: monthFromNow(5, 8), fee: 300, createdBy: "admin_1", createdAt: new Date().toISOString(),maxRegistrations: 100,
    },
    // EEE
    {
      id: "evt_eee_1", title: "Renewable Energy Expo", stream: "EEE",
      description: "Exhibit and compete with solar, wind, and green energy projects. Open to all years.",
      date: daysFromNow(30), fee: 130, createdBy: "admin_2", createdAt: new Date().toISOString(),maxRegistrations: 100,
    },
    {
      id: "evt_eee_2", title: "Power Systems Symposium", stream: "EEE",
      description: "Deep dive into smart grids, power quality, and the future of electrical infrastructure.",
      date: daysFromNow(60), fee: 150, createdBy: "admin_2", createdAt: new Date().toISOString(),maxRegistrations: 100,
    },
    {
      id: "evt_eee_3", title: "Electric Vehicle Workshop", stream: "EEE",
      description: "Understand EV architecture, battery management, and motor control with live demos.",
      date: monthFromNow(3, 12), fee: 200, createdBy: "admin_2", createdAt: new Date().toISOString(),maxRegistrations: 100,
    },
    {
      id: "evt_eee_4", title: "Industrial Automation Summit", stream: "EEE",
      description: "PLC programming, SCADA systems, and industry 4.0 applications in manufacturing.",
      date: monthFromNow(4, 28), fee: 175, createdBy: "admin_2", createdAt: new Date().toISOString(),maxRegistrations: 100,
    },
    // Mechanical
    {
      id: "evt_mech_1", title: "RoboRace Championship", stream: "Mechanical",
      description: "Build and race autonomous robots through obstacle courses. Team event (3-5 members).",
      date: daysFromNow(28), fee: 160, createdBy: "admin_2", createdAt: new Date().toISOString(),maxRegistrations: 100,
    },
    {
      id: "evt_mech_2", title: "CAD Design Competition", stream: "Mechanical",
      description: "Design a mechanical component using SolidWorks or AutoCAD. Best design wins industry mentorship.",
      date: daysFromNow(55), fee: 100, createdBy: "admin_2", createdAt: new Date().toISOString(),maxRegistrations: 100,
    },
    {
      id: "evt_mech_3", title: "Manufacturing Tech Expo", stream: "Mechanical",
      description: "Explore 3D printing, CNC machining, and advanced manufacturing processes.",
      date: monthFromNow(2, 22), fee: 140, createdBy: "admin_2", createdAt: new Date().toISOString(),maxRegistrations: 100,
    },
    {
      id: "evt_mech_4", title: "Thermal Engineering Seminar", stream: "Mechanical",
      description: "Heat transfer, thermodynamics applications in aerospace and automotive industries.",
      date: monthFromNow(4, 14), fee: 120, createdBy: "admin_2", createdAt: new Date().toISOString(),maxRegistrations: 100,
    },
    // Civil
    {
      id: "evt_civil_1", title: "Green Building Design", stream: "Civil",
      description: "Design eco-friendly structures. Jury includes practicing architects and civil engineers.",
      date: daysFromNow(40), fee: 130, createdBy: "admin_1", createdAt: new Date().toISOString(),maxRegistrations: 100,
    },
    {
      id: "evt_civil_2", title: "Structural Engineering Challenge", stream: "Civil",
      description: "Build strongest structure using limited materials. Tested under load. Team competition.",
      date: daysFromNow(65), fee: 100, createdBy: "admin_1", createdAt: new Date().toISOString(),maxRegistrations: 100,
    },
    {
      id: "evt_civil_3", title: "Smart City Planning Workshop", stream: "Civil",
      description: "Urban planning, GIS, and sustainable infrastructure for modern smart cities.",
      date: monthFromNow(3, 18), fee: 150, createdBy: "admin_1", createdAt: new Date().toISOString(),maxRegistrations: 100,
    },
    {
      id: "evt_civil_4", title: "Infrastructure Summit", stream: "Civil",
      description: "Bridges, tunnels, and national infrastructure projects — site visits and panel discussions.",
      date: monthFromNow(5, 3), fee: 180, createdBy: "admin_1", createdAt: new Date().toISOString(),maxRegistrations: 100,
    },
    // Biotechnology
    {
      id: "evt_bio_1", title: "BioHack 2025", stream: "Biotechnology",
      description: "Bioinformatics hackathon — analyze real genomic datasets and present findings.",
      date: daysFromNow(32), fee: 180, createdBy: "admin_2", createdAt: new Date().toISOString(),maxRegistrations: 100,
    },
    {
      id: "evt_bio_2", title: "Lab Techniques Workshop", stream: "Biotechnology",
      description: "PCR, gel electrophoresis, cell culture — guided lab sessions with research faculty.",
      date: daysFromNow(48), fee: 250, createdBy: "admin_2", createdAt: new Date().toISOString(),maxRegistrations: 100,
    },
    {
      id: "evt_bio_3", title: "Pharma Innovation Summit", stream: "Biotechnology",
      description: "Drug discovery, clinical trials, and career paths in pharmaceutical biotechnology.",
      date: monthFromNow(2, 28), fee: 150, createdBy: "admin_2", createdAt: new Date().toISOString(),maxRegistrations: 100,
    },
    {
      id: "evt_bio_4", title: "Environmental Biotech Expo", stream: "Biotechnology",
      description: "Bioremediation, waste management, and sustainable biotechnology for environment.",
      date: monthFromNow(4, 10), fee: 130, createdBy: "admin_2", createdAt: new Date().toISOString(),maxRegistrations: 100,
    },
  ];

  await seedUsers(users);
  await seedEvents(events);

  // Seed wallets for demo students
  await upsertWallet({ userId: "student_1", balance: 500, totalAdded: 500, totalSpent: 0 });
  await upsertWallet({ userId: "student_2", balance: 300, totalAdded: 300, totalSpent: 0 });
  await upsertWallet({ userId: "student_3", balance: 750, totalAdded: 750, totalSpent: 0 });

  await markSeeded();
}
