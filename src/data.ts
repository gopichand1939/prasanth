export const motto = 'Learn with curiosity. Grow with discipline. Lead with courage.'
export const ending = 'Your story is not finished. Every question you ask, every lesson you learn and every challenge you overcome becomes another chapter in the extraordinary person you are becoming.'

export const journey = [
  ['Class 1', 'The Beginning of Curiosity', 'Little questions opened big doors.'],
  ['Class 2', 'Discovering the World', 'New ideas made the familiar feel full of wonder.'],
  ['Class 3', 'Building Foundations', 'Every small step added to a stronger foundation.'],
  ['Class 4', 'Learning to Question', 'Asking why became part of the adventure.'],
  ['Class 5', 'Expanding My Knowledge', 'More subjects brought more ways to explore.'],
  ['Class 6', 'Exploring New Horizons', 'Fresh challenges helped curiosity travel further.'],
  ['Class 7', 'Becoming a Young Thinker', 'Today is a new chapter, still being written.'],
].map(([year, title, line], i) => ({ year, title, line, id: `class-${i + 1}` }))

export const subjects = [
  { name: 'English & Grammar', icon: '✍️', color: '#edae69', detail: 'Words, stories, sentence craft, and clear communication.' },
  { name: 'Mathematics', icon: '∑', color: '#9c9df8', detail: 'Patterns, numbers, geometry, and patient problem solving.' },
  { name: 'Science & Physics', icon: '⚛', color: '#68d9cc', detail: 'Forces, energy, matter, living things, and everyday questions.' },
  { name: 'Space', icon: '🪐', color: '#d6a3ef', detail: 'Planets, stars, missions, and the scale of the universe.' },
  { name: 'Chemistry', icon: '⚗', color: '#f28f8f', detail: 'Materials and reactions, explored with safe experiments.' },
  { name: 'Social Science', icon: '🌍', color: '#9bd28d', detail: 'People, places, history, civics, and the stories we share.' },
  { name: 'Reasoning & Aptitude', icon: '◇', color: '#75b5ef', detail: 'Spotting patterns and explaining how an answer makes sense.' },
  { name: 'Technology', icon: '⌘', color: '#e8ce76', detail: 'Computers, thoughtful making, digital skills, and new ideas.' },
]

export const questions = [
  { topic: 'Science', q: 'Which force keeps planets in orbit around the Sun?', options: ['Friction', 'Gravity', 'Magnetism'], answer: 1, why: 'Gravity attracts objects with mass and helps keep planets in orbit.' },
  { topic: 'Mathematics', q: 'What is 25% of 80?', options: ['20', '25', '40'], answer: 0, why: '25% is one quarter, and one quarter of 80 is 20.' },
  { topic: 'English', q: 'Which word is the adjective: “A bright star appeared”?', options: ['star', 'appeared', 'bright'], answer: 2, why: '“Bright” describes the noun “star,” so it is an adjective.' },
  { topic: 'Space', q: 'Which planet is famous for its prominent ring system?', options: ['Saturn', 'Mars', 'Mercury'], answer: 0, why: 'Saturn has a striking system of rings made mostly of ice and rock.' },
  { topic: 'Reasoning', q: 'What comes next: 3, 6, 12, 24, …?', options: ['30', '36', '48'], answer: 2, why: 'Each number doubles, so 24 × 2 = 48.' },
]

export const navItems = [
  ['/', 'Home'], ['/journey', 'My Journey'], ['/about', 'About Me'], ['/daily-life', 'Daily Life'],
  ['/subjects', 'Subjects & Skills'], ['/curiosity', 'Science & Space'], ['/projects', 'Projects & Memories'],
  ['/progress', 'Progress'], ['/tests', 'Test Studio'], ['/future', 'Dreaming Forward'],
] as const
