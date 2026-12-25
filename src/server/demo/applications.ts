import {
  GRACE_ESSAY,
  HANNAH_ESSAY,
  LEILA_ESSAY,
  OLIVIA_ESSAY,
  OLIVIA_FIRST_DRAFT,
  OLIVIA_SECOND_DRAFT,
  RUTH_ESSAY,
} from "./essays";
import type { DemoApplication } from "./types";

/**
 * Essays and activities by student id, matching each student's tasks, hours
 * and session notes in students.ts. Everything here is made up.
 */
export const DEMO_APPLICATIONS: Record<string, DemoApplication> = {
  // The third draft just came in and needs a last read.
  "olivia-ferreira": {
    personalEssay: {
      status: "TO_REVIEW",
      receivedDay: -2,
      draft: OLIVIA_ESSAY,
      earlierDrafts: [
        {
          draft: OLIVIA_FIRST_DRAFT,
          feedback:
            "This is a list of what you've done. Pick one person from the clinic and stay with them.",
        },
        {
          draft: OLIVIA_SECOND_DRAFT,
          feedback:
            "Excellent. The bus route is the heart of it. Trim the opening so we get to him sooner, and show me the joke about the eggs instead of what it taught you.",
        },
      ],
    },
    activities: [
      {
        kind: "VOLUNTEER_CLINICAL",
        title: "Memory clinic volunteer",
        organization: "Beacon Harbor Memory Clinic, Providence, US",
        months: [-27],
        contact: "Dana Reyes, volunteer lead, dana.reyes@example.org",
        hours: 275,
        hoursToCome: 60,
        description:
          "Sat with patients and families before appointments, helped with check-in forms, and ran a weekly music hour. Wrote the one-page guide new volunteers now get on their first day.",
        meaning:
          "I learned to stop correcting people and start listening. It changed how I talk to my own grandfather, and it's why I want to work in neurology.",
      },
      {
        kind: "RESEARCH",
        title: "Research assistant, memory lab",
        organization: "Beacon Harbor University, Providence, US",
        months: [-30],
        contact: "Dr. Priscilla Okoye, lab head, p.okoye@example.edu",
        hours: 800,
        description:
          "Prepared tissue samples, ran and scored behavior tests, and kept the lab's records. Found a labeling mistake that meant repeating a month of work, and wrote the checklist that stops it happening again.",
        meaning:
          "It taught me that being careful is a way of caring. Nobody would have noticed the mistake, and the patients are the ones who would have paid for it.",
      },
      {
        kind: "TEACHING",
        title: "Peer tutor, organic chemistry",
        organization: "Beacon Harbor University, Providence, US",
        months: [-15],
        contact: "Tom Lindgren, tutoring center, 555-0134",
        hours: 160,
        hoursToCome: 40,
        description:
          "Led two group sessions a week for students retaking the course. Built practice sheets from the mistakes they made most.",
        feedback: "Say how many students, and how they did.",
      },
      {
        kind: "PAID_CLINICAL",
        title: "Hospital medical assistant",
        months: [-18],
        hours: 600,
      },
    ],
  },

  // Applying again. Her new draft has waited more than a week.
  "ruth-abramson": {
    personalEssay: {
      status: "TO_REVIEW",
      receivedDay: -9,
      draft: RUTH_ESSAY,
    },
    activities: [
      {
        kind: "PAID_CLINICAL",
        title: "Hospice aide",
        organization: "Hudson Falls Hospice, Hudson Falls, US",
        months: [-29],
        contact: "Marian Cole, nurse manager, 555-0171",
        hours: 1150,
        hoursToCome: 300,
        description:
          "Bathed, fed and turned patients on a 14-bed unit, and sat with families overnight. Trained five new aides. Started a notebook at the nurses' desk for what each patient likes to be called, eat and listen to.",
        meaning:
          "I nearly left this job after I was rejected, and it's the reason I'm applying again. I learned to wait for the second answer, because the first one is usually \"fine\".",
      },
      {
        kind: "VOLUNTEER_OTHER",
        title: "Meals and visits for older neighbors",
        organization: "Neighbors' Table, New Haven, US",
        months: [-40, -6],
        contact: "Joel Abrams, coordinator, joel.abrams@example.org",
        hours: 620,
        description:
          "Delivered meals to 12 homes every week and stayed to talk. Called families when something seemed wrong, like an unopened fridge or a new bruise.",
      },
      {
        kind: "RESEARCH",
        title: "Oral history of a mill town",
        organization: "Hudson Falls College, Hudson Falls, US",
        months: [-46, -43],
        contact: "Dr. Ellen Marsh, anthropology, e.marsh@example.edu",
        hours: 200,
        receivedDay: -2,
        description:
          "Recorded and transcribed interviews with 18 women who worked at the mill before it closed. The recordings are now in the town library.",
      },
    ],
  },

  // The outline is there, the full draft is late.
  "priya-raman": {
    personalEssay: {
      draft: `My grandmother ran her clinic from the front room of her house. The waiting room was the stairs.

(next: the day the power went out. then mom's diagnosis. then why skin?)`,
      feedback:
        "Start with the stairs, that line is yours. Pick the power cut or the diagnosis, not both.",
      nextDueDay: -12,
    },
    activities: [
      {
        kind: "VOLUNTEER_OTHER",
        title: "Free skin check days",
        organization: "Eastside Community Center, San Diego, US",
        months: [-26, -2],
        contact: "Rosa Medina, center director, 555-0112",
        hours: 150,
        description:
          "Helped run a free skin check every month for two years at a community center. Booked follow-up visits and called people who missed them.",
      },
      { kind: "RESEARCH", title: "Research, immunology lab", hours: 600 },
    ],
  },

  // First draft was strong. The second is late.
  "leila-haddad": {
    personalEssay: {
      draft: LEILA_ESSAY,
      feedback:
        "Strong first draft. Next: one moment from the hospital, so they see you with patients too.",
      nextDueDay: -9,
    },
  },

  // All the activities are owed, and the ones here show what goes wrong.
  "grace-oyelaran": {
    personalEssay: {
      status: "FINAL",
      draft: GRACE_ESSAY,
      feedback: "Don't touch it. This is ready.",
    },
    activities: [
      {
        kind: "HEALTH_ADVOCACY",
        title: "Sickle cell awareness chapter lead",
        organization: "Blue Ridge Sickle Cell Alliance, Asheville, US",
        months: [-32],
        contact: "Denise Carter, alliance chair, d.carter@example.org",
        hours: 700,
        hoursToCome: 150,
        description:
          "Started the chapter with 4 people and grew it to 60. We ran blood drives, trained volunteers to share their stories with hospital staff, and set up rides so patients could get to appointments. I planned the calendar, looked after the budget, and spoke at the county hospital twice. In our second year we collected 212 units of blood, and the hospital asked us to help rewrite the guide its emergency nurses use when someone comes in with sickle cell pain. I also matched new patients with someone who had been through the same thing, checked in with both of them every month, and kept a list of clinics that see adults, because there wasn't one. That list is now on the state's website, and three clinics have asked to be added to it.",
        meaning: "",
      },
      {
        kind: "PAID_CLINICAL",
        title: "Emergency department scribe",
        organization: "Asheville County Hospital, Asheville, US",
        months: [-14],
        description:
          "Wrote notes for doctors during night shifts and learned how decisions get made when there isn't much time.",
      },
      {
        kind: "RESEARCH",
        title: "Blood bank lab assistant",
        organization: "Carolina Blood Center, Asheville, US",
        months: [-20],
        contact: "Dr. Ruben Falk, research lead, r.falk@example.org",
        hours: 340,
        description:
          "Labeled and tested samples for a study on how long donated blood keeps, and ran routine checks on equipment.",
      },
    ],
  },

  // School essays, with the late one half done.
  "hannah-lindqvist": {
    personalEssay: { status: "FINAL", draft: HANNAH_ESSAY },
    schoolEssays: [
      {
        title: "Rosalind Franklin: why this school",
        maxLength: 1000,
        deadline: "Rosalind Franklin secondary application",
        draft:
          "I want to train beside the nurses, pharmacists and physical therapists I'll be working with for the rest of my life. In my town they were often the same person.",
        feedback: "Good start. Add one thing only this school offers.",
        nextDueDay: 2,
      },
      {
        title: "Rosalind Franklin: a time you failed",
        maxLength: 200,
        deadline: "Rosalind Franklin secondary application",
        status: "TO_REVIEW",
        receivedDay: -1,
        draft:
          "I failed my first chemistry exam because I was too proud to ask for help. I went to every office hour after that, and by spring I was the one running the study group. I still have the first exam. It's pinned above my desk.",
      },
      {
        title: "Creighton: serving others",
        maxLength: 1500,
        deadline: "Creighton secondary application",
      },
    ],
  },
};
