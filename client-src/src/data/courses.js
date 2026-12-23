/* Single source of truth for the whole site.
 *
 * A course → modules → lessons. Every lesson is one of the self-contained
 * interactive pages under client-src/public/<folder>/<id>/, shown inside the
 * course chrome.
 *
 * A lesson entry is just identity — { id, title, minutes, blurb }. Every path
 * is derived from it, so no entry ever spells out a file name:
 *
 *   route   /<courseId>/<lessonId>            the page a learner links to
 *   lab     /<courseId>/<lessonId>/full       the lab on its own, no chrome
 *   file    /<folder>/<lessonId>/index.html   the raw file the host serves
 *   thumb   /<folder>/<lessonId>/thumb.png    add `thumb: false` if there
 *                                             is none yet — the card then
 *                                             falls back to course art
 *
 * `folder` is the directory under public/ that holds the course's labs; it is
 * spelt out per course because Problem Solving's labs live in `others/`, a
 * name that predates the course and that live URLs still point at.
 *
 * To add a lesson: drop its folder under public/ and add an entry below.
 * Routes, the sidebar and the page counts all follow from this file — there is nothing else to register.
 */

export const courses = [
  // ─────────────────────────────────────────────── Java
  {
    id: 'java',
    folder: 'java',
    title: 'Java',
    label: 'Java',
    tagline: 'From your first line of code to objects that model the real world.',
    accent: 'var(--java)',
    accentBg: 'var(--java-bg)',
    modules: [
      {
        id: 'how-java-runs',
        title: 'How Java Runs',
        summary: 'Source, bytecode and the JVM — why one compiled file runs on every OS.',
        lessons: [
          { id: 'java-platform-independence', title: 'Java Platform Independence', minutes: 15,
            blurb: 'Compile Hello.java once on Linux, carry the same Hello.class to Windows and macOS, and watch each JVM turn it into native instructions.' },
        ],
      },
      {
        id: 'types-and-casting',
        title: 'Data types',
        summary: 'What a value is, how much room it takes, and what is lost when it moves.',
        lessons: [
          { id: 'type-casting-foundry', title: 'The Casting Foundry', minutes: 20,
            blurb: "Pour values between Java's primitive containers — see what fits, what spills, and watch the bits fall away when you cast." },
        ],
      },
      {
        id: 'decisions',
        title: 'Loops and Conditional Statement',
        summary: 'Branching, priority, and repeating work without copy-paste.',
        lessons: [
          { id: 'smart-data-guardian', title: 'Smart Data Guardian', minutes: 25,
            blurb: 'Build a 7-day mobile data checker by doing — variables, conditionals, loops and a running total, one stage at a time.' },
        ],
      },
      {
        id: 'strings',
        title: 'Strings and String Methods',
        summary: 'The methods that turn fiddly text handling into one readable line.',
        lessons: [
          { id: 'riya-job-hunt', title: "Riya's Job Hunt", minutes: 20,
            blurb: 'An interactive 13-scene story deck for learning Java String methods — read the story, guess the method, then flip.', thumb: false },
          { id: 'fraud-detective', title: 'Bank Fraud Detective', minutes: 25,
            blurb: 'Play the fraud analyst: dissect a suspicious transaction with Java String methods, expose every red flag, then approve or reject.' },
          { id: 'lifecare-hospital', title: 'LifeCare Hospital', minutes: 30,
            blurb: 'A 10-department hospital adventure where each real-world problem teaches one Java String method — from registration to the dashboard.' },
        ],
      },
      {
        id: 'arrays',
        title: 'Arrays',
        summary: 'Many values under one name — and what happens when you give that idea rows and columns.',
        lessons: [
          { id: 'grid-world', title: 'GridWorld', minutes: 35,
            blurb: 'Nine worlds and three playgrounds — a cineplex, a farm, a wildfire, a chessboard, a dungeon crawl and more — all the same int[][] underneath. Flip Matrix X-ray for the raw numbers, and the Code Mirror echoes the Java behind every move.' },
        ],
      },
      {
        id: 'objects',
        title: 'Classes and Objects',
        summary: 'Describe the thing once, then build as many as you need.',
        lessons: [
          { id: 'monster-battle', title: 'Monster Battle Academy', minutes: 25,
            blurb: 'Design a monster battle game step by step — learn how objects model real things by deciding what every monster needs.' },
          { id: 'rapido-backend', title: 'Build the Rapido Backend', minutes: 35,
            blurb: 'A six-step assignment: design the Passenger, Vehicle, Rider and Ride classes behind a ride-booking app, then see the same ride as the passenger, the rider and the owner.' },
          { id: 'swiggy-kitchen', title: 'Build the Swiggy Backend', minutes: 40,
            blurb: 'A seven-step assignment: model a food order end to end — and meet the idea that one object can hold a whole list of others.' },
          { id: 'event-registration', title: 'Event Registration Playground', minutes: 25,
            blurb: 'Step through one action at a time and watch four classes collaborate — Main asks, EventRegistration decides, Participant objects get built, FileManager keeps the records. Then read the same program as a participant list, as raw file rows, and as a UML diagram.' },
          { id: 'booking-and-rental', title: 'Room Booking & Vehicle Rental', minutes: 40,
            blurb: 'Sign in as the admin or as a guest and get two different applications out of one set of classes. The admin adds rooms and vehicles, edits their prices and reads the revenue; the guest can only search what exists, book it, hand it back and leave a review. Two playgrounds, four object types, and a UML diagram that shows why it is still just one RoomBooking class.' },
          { id: 'my-expense-tracker', title: 'Expense Tracker Playground', minutes: 25,
            blurb: 'Step through the calls one at a time and watch four classes talk to each other — Main asks, ExpenseTracker delegates, Expense objects get built, FileManager writes the CSV. Then read the same program as a report and as a UML diagram.' },
          { id: 'notes-app', title: 'Notes App — Why Multiple Classes?', minutes: 30,
            blurb: 'Add, search and delete notes one call at a time and watch Main, NotesManager, Note and FileManager hand work to each other. Then follow the story of the one-class version that kept growing until splitting it was the only way out.' },
        ],
      },
      {
        id: 'interfaces',
        title: 'Interfaces',
        summary: 'One agreed list of methods, and every class that signs up keeping it its own way.',
        lessons: [
          { id: 'interface-simulator', title: 'Interface Simulator', minutes: 30,
            blurb: 'Six things a phone talks to — Wi-Fi, a printer, a camera, notifications, login, payment — and one call that lands somewhere different every time. Step it line by line with the application view and the Java view side by side, watch which class actually answers, then wire your own in the playground and try the challenge.' },
          { id: 'interface-lab', title: 'Interface Lab', minutes: 30,
            blurb: 'The same six devices, worked the other way round: every time you swap the Wi-Fi network or the printer or the bank, Discovery stops and asks you what just changed — the reference type, the object, or the call. Answer, get the reason, then open the class map and see one interface with every class that signed up to it.' },
        ],
      },
      {
        id: 'abstract-classes',
        title: 'Abstract Classes',
        summary: 'A half-written parent: the steps every child shares, and the one step each must write itself.',
        lessons: [
          { id: 'abstract-class-simulator', title: 'Abstract Class Simulator', minutes: 30,
            blurb: 'Four systems — a food order, a support desk, an AI assistant, an AI agent — and the same shape underneath each one. Run an order and watch placeOrder, prepareFood, generateBill and handover come straight from FoodOrder while packFood lands in BiryaniOrder, PizzaOrder or Chicken65Order instead. Switch the subclass and only that one step changes. Then answer the question the lab is really asking: when you add Shawarma tomorrow, which method do you have to write?' },
        ],
      },
      {
        id: 'static',
        title: 'Static',
        summary: 'Values that belong to the whole application rather than to any one object.',
        lessons: [
          { id: 'design-studio-static', title: 'Design Studio', minutes: 25,
            blurb: 'Run a Canva-like design app where one static field decides everything: flip the plan from FREE to PRO and watch templates, videos, audio and exports unlock together. Then follow the call from Templates to PremiumChecker to AppConfig, see five objects all reading the same shared value, edit AppConfig and re-run it, and finish on the one question worth asking before writing static.' },
        ],
      },
      {
        id: 'collections',
        title: 'Collections',
        summary: 'Filing work under the person who holds it, so every question has an instant answer.',
        lessons: [
          { id: 'collections-lab', title: 'Collections Lab', minutes: 35,
            blurb: 'Ten problems, and the same question each time: which collection does this actually need? Keep notes in an ArrayList, run a hospital queue, collect unique names, look one up in a HashMap, rank a leaderboard with a TreeSet — then swap the type and watch the queue serve the patient who just walked in. Nothing to memorize; you change it, run it and see.' },
          { id: 'sprintboard', title: 'SprintBoard', minutes: 25,
            blurb: 'Plan an AI study app sprint by sprint — hand every stage to a teammate, then run the day and watch where everyone stands.' },
          { id: 'quotesogram', title: 'QuotesOGram', minutes: 45,
            blurb: 'A social network for short quotes, running whole: sign in, post, follow, knock on a private account and wait to be let in, read a feed built only from the people you follow, and chat. Then open Demo and watch the classes behind it — Main, Authentication, QuotesOgram, FileHandling — hand one operation down the line, arrow by arrow.' },
          { id: 'memory-wall', title: 'Memory Wall', minutes: 20,
            blurb: 'Pin notes with tags, find them by tag, and like, mark helpful or share each one just once — a Map from every tag to its notes, and a Set of names behind every reaction.' },
        ],
      },
      {
        id: 'file-handling',
        title: 'File Handling',
        summary: 'Making what a program writes survive after it stops running.',
        lessons: [
          { id: 'mission-control', title: 'Mission Control', minutes: 30,
            blurb: 'A spacecraft goes silent at 10:07 — work the black-box log one record at a time, decide what matters, and find out you have been thinking like a file-reading program all along.' },
          { id: 'alien-decoder', title: 'Alien Decoder', minutes: 20,
            blurb: 'Step into the computer and decode an alien transmission by hand — read a dictionary file line by line, build the lookup in memory, then meet the code that has no meaning.' },
          { id: 'diary-app', title: 'Build the Diary App', minutes: 35,
            blurb: 'A four-step assignment: sign up, open a calendar on a blank page, write the day down, then close the diary and open it again to find every written day still there.' },
          { id: 'quiz-app', title: 'Build the Quiz App', minutes: 40,
            blurb: 'A six-step assignment: take a name, pick a level and a topic, run ten questions against one clock, then save the score and fight for a place in the top five.' },
          { id: 'file-detective', title: 'File Detective', minutes: 30,
            blurb: 'Work a case out of five raw text files: pin the records, build the timeline, catch the statement that contradicts the evidence — then write the engine that does it for any case.' },
          { id: 'detective-case', title: 'Detective Case File', minutes: 30,
            blurb: 'Twelve lab events, five cases to close: watch the incident replay, work out who used Computer 3, who was still inside at 09:00, who never left and who stayed longest — then write the Evidence, FileManager and Investigator classes that read the same log out of a text file.' },
          { id: 'songbox', title: 'SongBox', minutes: 30,
            blurb: 'Sixty real songs live in one text file — split a line into its five fields, pick any mix of genres and artists, then play the shortlist you built and walk it with next and previous.' },
        ],
      },
      {
        id: 'networking-and-threads',
        title: 'Networking & Threads',
        summary: 'Two programs talking over a wire, and several things happening at once inside each one.',
        lessons: [
          { id: 'nawabi-kitchen', title: 'Nawabi Kitchen', minutes: 35,
            blurb: 'Order a biryani and watch it walk six stages on its own clock. Order four more while the first is still cooking and you get five cards sitting at five different stages at once — nothing queues behind anything. Then build the same restaurant as a Java console app: Main opens the Hall, the Hall takes the order and comes straight back for the next one, and the Kitchen gives every order a thread of its own. Make the Hall wait for the food instead and the whole restaurant stops.' },
          { id: 'tally', title: 'Tally', minutes: 30,
            blurb: 'A sixty-second mental-maths sprint and a head-to-head duel against an online player — then open the Assignment tab and see the client socket, the game server and the one thread per player that make it work.' },
          { id: 'podium', title: 'Podium', minutes: 35,
            blurb: 'Take a seat in a room for three and race the others through ten sums, with every join and every prize announced to the room — then build it in Java: one server, three clients, a thread per player, and the finish order saved to a file.' },
          { id: 'yelam', title: 'IPL Player Auction', minutes: 30,
            blurb: 'Take a paddle as an IPL franchise with ₹30 Cr and six slots. One auctioneer owns the clock and the bid, rivals walk in mid-lot, every call reaches the whole hall, and ten quiet seconds bring the hammer down.' },
          { id: 'app-curfew', title: 'App Curfew', minutes: 25,
            blurb: "Search a phone's open apps and send the runaway ones home — then build the real screen-time tool: list every running process, find the one by name, pull its PID, and shut it down for good." },
          { id: 'dockcheck', title: 'DockCheck', minutes: 25,
            blurb: 'Tap a dock number and watch it scan live or free — then write the Java that asks the OS itself: run netstat or lsof, read every line, and report whether that port is actually listening.' },
          { id: 'detail-bay', title: 'Detail Bay', minutes: 30,
            blurb: 'Send a car to the Detail Bay and watch the front desk pause on it — then launch a second, completely separate Java program from your own, wait for it to finish, and print everything it said.' },
          { id: 'archive-room', title: 'Archive Room', minutes: 25,
            blurb: 'Search every drawer in the archive room at once and watch the matches slide out — then build the Java searcher that runs grep or findstr for you and reads back every file it found.' },
        ],
      },
      {
        id: 'java-with-database',
        title: 'Java with Database',
        summary: 'Java programs that keep their data in a database, so it is still there tomorrow.',
        lessons: [
          { id: 'mysql-hub', title: 'MySQL Hub', minutes: 60,
            blurb: 'Three apps in one place: Jeeves, the dining-hall menu for six work locations with meal feedback; a 3D Tamil Nadu fuel map that finds stations and plans a route; and an SQL injection lab that breaks a login with string concatenation, then fixes it with a PreparedStatement.' },
        ],
      },
      {
        id: 'web-and-servlet',
        title: 'Web and Servlet',
        summary: 'How a web app remembers who you are between requests — cookies, sessions and the servlets behind them.',
        lessons: [
          { id: 'cookies', title: 'Cookies', minutes: 20,
            blurb: 'Daybreak, a start page that knows who you are: pick a name, theme and greeting language, choose whether to be remembered for 7 days, and watch your visit count and last visit come back next time — until you tell it to forget you.' },
          { id: 'servlet-request-flow', title: 'Servlet Request Flow', minutes: 25,
            blurb: 'Follow a request through Tomcat in 3D across three real journeys — a payment gateway, Login with Google and an AI shopping order — and see exactly when forward() keeps the same request inside the server and when sendRedirect() sends the browser off with a 302.' },
        ],
      },
      {
        id: 'web-apps',
        title: 'Web Apps',
        summary: 'Complete web applications that bring sign-in, profiles, sessions and cookies together into one working product.',
        lessons: [
          { id: 'pulsejob', title: 'PulseJobs', minutes: 30,
            blurb: 'A job portal end to end: create an account, set up a three-step profile of education, target roles and skills, then get jobs ranked by match score, apply through a slide-over form and track or withdraw your applications — with your theme and filter defaults remembered in cookies.' },
          { id: 'medpro', title: 'MedPro Pharmacy', minutes: 35,
            blurb: 'Walk into a 3D neighbourhood pharmacy, ask for a medicine and watch it come off the shelf. Every search, stock check and order is a REST API call: open the API Inspector to see the request, the input checks and the exact SQL it ran.' },
          { id: 'cinema-pettai', title: 'Cinema Pettai', minutes: 30,
            blurb: 'Lead four friends through a 3D sunset city, on foot or by car, auto or bike, to its cinemas, book seats together and watch the film. Then open the API playground: search showtimes and book tickets as REST calls, and read the validation, the parameterised SQL and the indexes behind each one.' },
        ],
      },
      {
        id: 'new-updates',
        title: 'New Updates',
        summary: 'How the language itself has changed — features added across Java versions, and what each one fixed.',
        lessons: [
          { id: 'switch-evolution', title: 'Switch Evolution', minutes: 25,
            blurb: 'Ride one value from Java 1.0 to Java 21 and watch switch grow up at every stop — enums, Strings, switch expressions, type patterns, record patterns, guards, case null, sealed types and exhaustiveness.' },
          { id: 'smart-parking', title: 'Smart Parking', minutes: 45,
            blurb: 'Run a five-slot lot with two gates and a sign board, then hunt five logic bugs hidden in a seven-class Java project that compiles cleanly. Feed your program\'s output back in and watch its own events drive a 3D replay of the lot.' },
        ],
      },
    ],
  },

  // ─────────────────────────────────────────────── Python
  {
    id: 'python',
    folder: 'python',
    title: 'Python',
    label: 'Python',
    tagline: 'A language that reads like English — and the habits that keep it honest.',
    accent: 'var(--python)',
    accentBg: 'var(--python-bg)',
    modules: [
      {
        id: 'getting-started',
        title: 'Variables and Data types',
        summary: 'Storing a value and getting it back out again.',
        lessons: [
          { id: 'variables-as-jars', title: 'Variables as Jars', minutes: 15,
            blurb: 'Understand variables with a restaurant-discount jar analogy.' },
        ],
      },
      {
        id: 'operators',
        title: 'Operators and Expressions',
        summary: 'Doing the maths, and what the program does with the result.',
        lessons: [
          { id: 'python-calculator', title: 'Python Calculator Demo', minutes: 15,
            blurb: 'An interactive UI that demonstrates how a Python calculator evaluates input.' },
        ],
      },
      {
        id: 'decisions',
        title: 'Conditional Statements',
        summary: 'if / elif / else, five different ways of making the branching physical.',
        lessons: [
          { id: 'pyif-conditionals', title: 'PyIf: Python Conditionals', minutes: 15,
            blurb: 'Learn Python if / elif / else through a guided interactive app.' },
          { id: 'pystory', title: 'PyStory: Learn Through Stories', minutes: 20,
            blurb: 'Learn Python conditionals through short, interactive story-driven scenarios.' },
          { id: 'time-decision-lab', title: 'Time Decision Lab', minutes: 15,
            blurb: 'Learn conditional statements by making time-based decisions.' },
          { id: 'decision-playground', title: 'Decision Playground', minutes: 15,
            blurb: 'An interactive playground for practising Python conditional logic.' },
          { id: 'detective-robot', title: 'Detective Robot', minutes: 20,
            blurb: 'Help a detective robot crack cases to learn Python logic and conditionals.' },
        ],
      },
      {
        id: 'logic-and-data',
        title: 'Lists and Logic',
        summary: 'Holding many values at once, and following a program one line at a time.',
        lessons: [
          { id: 'list-integer-lab', title: 'List Integer Lab', minutes: 15,
            blurb: 'Experiment interactively with Python integer lists.' },
          { id: 'logic-step-explorer', title: 'Logic Step Explorer', minutes: 15,
            blurb: 'Step through Python program logic one line at a time.' },
          { id: 'code-drop', title: 'Code Drop: Learn by Playing', minutes: 20,
            blurb: 'Build Python programs by dragging and dropping code blocks into place.' },
          { id: 'python-code-jumble', title: 'Python Code Jumble', minutes: 15,
            blurb: 'Reassemble scrambled Python code in a biology-themed coding game.' },
        ],
      },
    ],
  },

  // ─────────────────────────────────────────────── Problem Solving
  {
    id: 'problem-solving',
    folder: 'others',
    title: 'Problem Solving',
    label: 'Problem Solving',
    tagline: 'Language-agnostic thinking — how to turn a vague request into a rule.',
    accent: 'var(--problem-solving)',
    accentBg: 'var(--problem-solving-bg)',
    modules: [
      {
        id: 'thinking-in-systems',
        title: 'System Design',
        summary: 'Breaking a problem down before a single line is written.',
        lessons: [
          { id: 'calculator-system-design', title: 'System Design: Calculator', minutes: 20,
            blurb: 'Explore how to design a calculator from a systems-thinking perspective.' },
          { id: 'division-remainder', title: 'The Remainder', minutes: 15,
            blurb: 'A thinking journey through division and the remainder (modulo) operation.' },
        ],
      },
      {
        id: 'algorithms',
        title: 'Algorithms',
        summary: 'Rules precise enough for a machine to follow without asking a question.',
        lessons: [
          { id: 'max-finder-1', title: 'Max Finder — Part 1', minutes: 15,
            blurb: 'A cinematic 3D visualization of finding the maximum value in a list (part 1).' },
          { id: 'max-finder-2', title: 'Max Finder — Part 2', minutes: 15,
            blurb: 'A cinematic 3D visualization of finding the maximum value in a list (part 2).' },
          { id: 'luhn-algorithm', title: 'Luhn Algorithm: 3D Explorer', minutes: 20,
            blurb: 'A cinematic 3D walkthrough of the Luhn checksum used to validate card numbers.' },
        ],
      },
      {
        id: 'logic-puzzles',
        title: 'Logic Puzzles',
        summary: 'Observation, number sense and deduction, practised one riddle at a time.',
        lessons: [
          { id: 'riddle-quest', title: 'Riddle Quest', minutes: 30,
            blurb: 'A 3D adventure across four realms: hunt for clues and solve 20 riddles of observation, maths and logic.' },
        ],
      },
    ],
  },

  // ─────────────────────────────────────────────── DBMS
  {
    id: 'dbms',
    folder: 'dbms',
    title: 'DBMS',
    label: 'DBMS',
    tagline: 'What an app must remember, and how to store each fact exactly once.',
    accent: 'var(--dbms)',
    accentBg: 'var(--dbms-bg)',
    modules: [
      {
        id: 'data-modelling',
        title: 'Data Modelling',
        summary: 'Turn what a client says into the things an app must remember, and keep every fact in one place.',
        lessons: [
          { id: 'make-it-remember', title: 'Make It Remember', minutes: 40,
            blurb: 'What must an app never forget? Read four client stories and draw what each business has to remember, then fix four messy spreadsheets: one fact, one place; one cell, one value; every real thing its own sheet.' },
        ],
      },
      {
        id: 'querying-data',
        title: 'Querying Data',
        summary: 'Ask questions of stored records, from a simple SELECT to joins across tables.',
        lessons: [
          { id: 'office-detective', title: 'Office Detective', minutes: 45,
            blurb: 'Watch a 3D office whose every badge tap and cafeteria purchase lands in a table, then answer questions about it: SELECT and WHERE, ORDER BY, GROUP BY, JOIN, predict tomorrow and check it against the records.' },
        ],
      },
      {
        id: 'indexes',
        title: 'Indexes',
        summary: 'How a database finds one row without checking every row.',
        lessons: [
          { id: 'index-playground', title: 'Index Playground', minutes: 20,
            blurb: 'Search a real 100-row students table and watch MySQL check every row. Then run CREATE INDEX and see what happens behind the scenes: scan, sort, merge, and build the tree bottom-up. Search again and find the row in 2 pages.' },
        ],
      },
      {
        id: 'transactions',
        title: 'Transactions',
        summary: 'Make a group of changes all happen, or none: COMMIT, ROLLBACK and SAVEPOINT.',
        lessons: [
          { id: 'tcl-transactions', title: 'TCL Transactions', minutes: 25,
            blurb: 'Asha sends Ravi ₹500 between two phones. Watch the money wait in the ledger until COMMIT seals it, cancel it with ROLLBACK, undo just a tip with a SAVEPOINT, then see what a dead battery, an overdraft error and a deadlock do. A bonus world compares MySQL, PostgreSQL and Oracle.' },
          { id: 'acid', title: 'ACID', minutes: 30,
            blurb: 'Four everyday stories, one per letter: send ₹500 and cut the connection halfway, grab the last Tatkal berths, race a stranger for the last phone, and pull the bank server\'s power mid-payment. Try each the right way and the wrong way.' },
        ],
      },
      {
        id: 'database-apps',
        title: 'Database-backed Apps',
        summary: 'A working app on top of the tables: accounts, orders that check stock, and reports read straight from the records.',
        lessons: [
          { id: 'kurinji-metro', title: 'Kurinji Metro', minutes: 40,
            blurb: 'A neighbourhood supermarket running on five tables. Shop and check out as a customer, then sign in as staff to restock products and read revenue reports built from the same orders. Open Behind the counter to watch the SQL each click runs and the rows it changes.' },
          { id: 'kaveri-kitchen', title: 'Kaveri Kitchen', minutes: 40,
            blurb: 'Follow one family\'s dinner order through a 3D restaurant, from the door to the plate, and watch every phone tap, kitchen screen and chef write to the live database. Then design the tables yourself and read insights and predictions from the records.' },
        ],
      },
    ],
  },
];

/* ── Helpers ──────────────────────────────────────────────────────────────
 * Everything below is derived. Components never walk the tree themselves, and
 * nothing outside this file builds a URL by hand. */

export const lessonKey = (courseId, moduleId, lessonId) => `${courseId}/${moduleId}/${lessonId}`;

export const getCourse = courseId => courses.find(c => c.id === courseId) || null;

/* Course pages live at /<courseId>, so a lab folder whose name differs from
   its course id would otherwise be unreachable by the pretty URL. Mapping the
   folder back onto the course lets /others/luhn-algorithm redirect to the
   canonical /problem-solving/luhn-algorithm instead of 404ing. */
export function resolveCourseId(idOrFolder) {
  const course = courses.find(c => c.id === idOrFolder || c.folder === idOrFolder);
  return course ? course.id : null;
}

/** Every lesson in every course, in course order, each one flattened with the
 *  context a card needs — its key, its URLs and its course/module. */
export function allLessons() {
  const out = [];
  courses.forEach(course => {
    course.modules.forEach(module => {
      module.lessons.forEach(lesson => {
        /* Two prefixes, deliberately: every URL a person sees is built from
           the course id, while the files live under /labs/ in the folder they
           have always used.

           The /labs/ prefix is not cosmetic. The host serves a directory by
           handing back its index.html, so a lab sitting at /java/<id>/ would
           occupy the lesson's own URL and answer it with the bare lab instead
           of the app. Keeping files and routes in separate namespaces is what
           lets every route below be a real page. */
        const route = `/${course.id}/${lesson.id}`;
        const dir = `/labs/${course.folder}/${lesson.id}`;
        out.push({
          ...lesson,
          key: lessonKey(course.id, module.id, lesson.id),
          route,                                    // the lab inside course chrome
          labRoute: `${route}/full`,                // the lab alone, no chrome
          src: `${dir}/index.html`,                 // the file itself, fetched not linked
          thumbnail: lesson.thumb === false ? null : `${dir}/thumb.png`,
          courseId: course.id,
          courseTitle: course.title,
          accent: course.accent,
          accentBg: course.accentBg,
          moduleId: module.id,
          moduleTitle: module.title,
        });
      });
    });
  });
  return out;
}

/** The lessons of one course as a flat ordered list — what the page counts
 *  are taken from. */
export function flatOrder(courseId) {
  return allLessons().filter(l => l.courseId === courseId);
}

/** A lesson by course and id. The module is not part of the URL — ids are
 *  unique within a course — so it is not part of the lookup either. */
export function findLesson(courseId, lessonId) {
  return allLessons().find(l => l.courseId === courseId && l.id === lessonId) || null;
}


/** The topic a course page shows: the one asked for in ?topic=, or the first
 *  when that is missing or names no topic of this course. */
export function activeTopicId(course, requested) {
  return course.modules.find(m => m.id === requested)?.id ?? course.modules[0]?.id ?? null;
}
