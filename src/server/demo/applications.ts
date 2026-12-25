import type { DemoApplication } from "./types";

/**
 * Essays and activities for the students who are writing, by student id.
 * They match each student's tasks and session notes in students.ts.
 * Everything here is made up.
 */
export const DEMO_APPLICATIONS: Record<string, DemoApplication> = {
  // Second draft is in and only needs a last read.
  "olivia-ferreira": {
    personalEssay: {
      status: "TO_REVIEW",
      draft: `On my third Saturday in the memory clinic, a retired bus driver asked me the same question eleven times. I counted, because counting is what I do when I'm nervous. By the eleventh I had stopped trying to correct him and started asking about his route.

He knew every stop. He knew which corner flooded and who got on without the fare. His wife, who had been staring at the floor, looked up and laughed for the first time that morning.

In the lab I study how memories are stored. I can tell you which cells are lost first. What I could not have told you, before that Saturday, is how much of a person is still there when the easy answers are gone, or how much it matters that someone in a white coat bothers to look.

I want to be the doctor who knows both halves of that: what is happening in the brain, and how to find the bus route.`,
      feedback:
        "Excellent. The bus route is the heart of it. Trim the opening so we get to him sooner.",
    },
    activities: [
      {
        title: "Memory clinic volunteer",
        hours: 275,
        description:
          "Sat with patients and families before appointments, helped with check-in forms, and ran a weekly music hour. Wrote the one-page guide new volunteers now get on their first day.",
        meaning:
          "I learned to stop correcting people and start listening. It changed how I talk to my own grandfather, and it's why I want to work in neurology.",
      },
      {
        title: "Research assistant, memory lab",
        hours: 800,
        description:
          "Prepared tissue samples, ran and scored behavior tests, and kept the lab's records. Found a labeling mistake that meant repeating a month of work, and wrote the checklist that stops it happening again.",
        meaning:
          "It taught me that being careful is a way of caring. Nobody would have noticed the mistake, and the patients are the ones who would have paid for it.",
      },
      {
        title: "Peer tutor, organic chemistry",
        hours: 160,
        description:
          "Led two group sessions a week for students retaking the course. Built practice sheets from the mistakes they made most.",
      },
      { title: "Hospital medical assistant", hours: 600 },
    ],
  },

  // The outline is there, the first draft is late.
  "priya-raman": {
    personalEssay: {
      draft: `My grandmother ran her clinic from the front room of her house. The waiting room was the stairs.

(next: the day the power went out. then mom's diagnosis. then why skin?)`,
      feedback:
        "Start with the stairs, that line is yours. Pick the power cut or the diagnosis, not both.",
    },
    activities: [
      {
        title: "Free skin check days",
        hours: 150,
        description:
          "Helped run four free skin checks at a community center. Booked follow-up visits and called people who missed them.",
      },
      { title: "Research, immunology lab", hours: 600 },
    ],
  },

  // First draft was strong. The second is late.
  "leila-haddad": {
    personalEssay: {
      draft: `We open the bakery at four. By the time my classmates are awake I have already told three people that yes, the bread is fresh, and one man that no, he should not be eating it, because I know what his last blood test said. He told me himself.

He buys the bread anyway. He also comes back to tell me his numbers.

I used to think the choice was between food and medicine. Every morning he reminds me it was never two things.`,
      feedback:
        "Strong first draft. Next: one moment from the hospital, so they see you with patients too.",
    },
  },

  // All the activities are owed, and the ones here show what goes wrong.
  "grace-oyelaran": {
    personalEssay: {
      status: "FINAL",
      draft: `My cousin planned her life around the drive. Two hours each way to the only doctor nearby who treats adults with sickle cell disease, and she had to be well enough to make it.

I started going with her to keep her company. I kept going because of the waiting room, where everyone knew everyone, and everyone had a story about an emergency room that did not believe them.

So I started writing the stories down. With permission, we read six of them to the nurses at our county hospital. The next month they asked us back, and this time they had questions.

I want to be a doctor two hours closer.`,
      feedback: "Don't touch it. This is ready.",
    },
    activities: [
      {
        title: "Sickle cell awareness chapter lead",
        hours: 700,
        description:
          "Started the chapter with 4 people and grew it to 60. We ran blood drives, trained volunteers to share their stories with hospital staff, and set up rides so patients could get to appointments. I planned the calendar, looked after the budget, and spoke at the county hospital twice. In our second year we collected 212 units of blood, and the hospital asked us to help rewrite the guide its emergency nurses use when someone comes in with sickle cell pain. I also matched new patients with someone who had been through the same thing, checked in with both of them every month, and kept a list of clinics that see adults, because there wasn't one. That list is now on the state's website, and three clinics have asked to be added to it.",
        meaning: "",
      },
      {
        title: "Emergency department scribe",
        description:
          "Wrote notes for doctors during night shifts and learned how decisions get made when there isn't much time.",
      },
      {
        title: "Blood bank lab assistant",
        hours: 340,
        description:
          "Labeled and sorted samples and ran routine checks on equipment.",
      },
    ],
  },

  // School essays, with the late one half done.
  "hannah-lindqvist": {
    personalEssay: {
      status: "FINAL",
      draft:
        "I grew up in a town where the vet was closer than the doctor, and people used both. That's a joke at home. It stopped being one the winter my dad waited three days with chest pain because of the snow and the drive.",
    },
    schoolEssays: [
      {
        title: "Rosalind Franklin: why this school",
        maxLength: 1000,
        draft:
          "I want to train beside the nurses, pharmacists and physical therapists I'll be working with for the rest of my life. In my town they were often the same person.",
        feedback: "Good start. Add one thing only this school offers.",
      },
      {
        title: "Rosalind Franklin: a time you failed",
        maxLength: 200,
        status: "TO_REVIEW",
        draft:
          "I failed my first chemistry exam because I was too proud to ask for help. I went to every office hour after that, and by spring I was the one running the study group. I still have the first exam. It's pinned above my desk.",
      },
      { title: "Creighton: serving others", maxLength: 1500 },
    ],
  },
};
