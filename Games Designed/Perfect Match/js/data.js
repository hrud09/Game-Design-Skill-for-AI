/* Perfect Match - all content and tuning numbers live here. */
(function (root) {
  const DATA = {
    TUNING: {
      days: 10,
      daySeconds: 240,
      marriageDaySeconds: 60,             // marriages run on their own clock: one real minute is one day of marriage
      weddingsPerDay: 4,
      startMoney: 90,
      startReputation: 50,
      feeBase: 1,
      feePerReputation: 0.28,
      bills: [['Rent', 20], ['Food', 12], ['Medicine', 8]],
      billsRisePerPhase: 5,               // medicine gets dearer each phase
      gain: { perfect: 2, good: 1 },      // reputation per day of marriage while strong
      timelineDays: 5,
      penalty: [0, 20, 16, 12, 8, 4],     // index = days the marriage lasted
      reasonBonus: 1,                     // reputation when the signed reason proves right
      repeatFailure: 1.5,                 // penalty multiplier when someone you already separated fails again
      maxReturns: 1,                      // times a separated person comes back to the pile
      trustFloor: 0.3,                    // share of the pile left at zero reputation
      trustFull: 50,                      // reputation needed for a full pile
      hardReputation: 70                  // above this, trickier candidates arrive
    },
    // Details that decide a marriage, and the day of the marriage on which each one surfaces.
    STAGE: { temperament: 1, profession: 2, rhythm: 2, family: 3, money: 3, age: 4, freetime: 4, children: 5 },
    // The reason the Ghotok signs, one per CV line: "Their natures will hold them together."
    REASONS: { age: 'Their ages', hometown: 'Where they come from', education: 'Their schooling', profession: 'Their work', temperament: 'Their natures', siblings: 'The families they grew up in', family: 'Their idea of home', money: 'How they treat money', rhythm: 'The hours they keep', freetime: 'How they spend free time', food: 'The food they love', children: 'Their wishes about children' },
    VERDICT: {
      right: 'You were right.', neutral: 'It neither helped nor hurt.', strain: 'It is pulling them apart.',
      broke: 'It helped to break them.', notEnough: 'You were right, but it was not enough.', early: 'They did not last long enough to find out.', nothing: 'It made no difference.'
    },
    // Every line on a CV, in reading order. Education, siblings, food and hometown never affect the result.
    ROWS: ['age', 'hometown', 'education', 'profession', 'temperament', 'siblings', 'family', 'money', 'rhythm', 'freetime', 'food', 'children'],
    LABELS: { age: 'Age', hometown: 'From', education: 'Studied', profession: 'Work', temperament: 'Nature', siblings: 'Siblings', family: 'Home', money: 'Money', rhythm: 'Hours', freetime: 'Free time', food: 'Loves', children: 'Children' },
    ALWAYS: ['hometown', 'education', 'siblings', 'food'],
    // wishes = how many of a person's wishes are written on the CV
    // perfect / good = lowest total for that result; worst = highest total for that result
    PHASES: [
      { from: 1, wishes: 1, pile: 30, details: ['temperament', 'profession', 'age'], perfect: 3, good: 1, worst: -2, memo: 'Not everything on a CV matters to a marriage. At the bottom, each person says who they are <b>looking for</b>. What people want is not always what lasts.' },
      { from: 3, wishes: 2, pile: 44, details: ['temperament', 'profession', 'age', 'family', 'money'], perfect: 4, good: 1, worst: -3, memo: 'CVs now describe the <b>home</b> each person wants, and how they treat <b>money</b>. Some people now ask for <b>two things</b>.' },
      { from: 5, wishes: 2, pile: 58, details: ['temperament', 'profession', 'age', 'family', 'money', 'rhythm', 'freetime'], perfect: 5, good: 2, worst: -4, memo: 'CVs now tell you the <b>hours</b> people keep and their <b>free time</b>.' },
      { from: 7, wishes: 2, pile: 70, details: ['temperament', 'profession', 'age', 'family', 'money', 'rhythm', 'freetime', 'children'], perfect: 5, good: 2, worst: -4, memo: 'CVs now say whether each person wants <b>children</b>.' },
      { from: 9, wishes: 2, pile: 80, details: ['temperament', 'profession', 'age', 'family', 'money', 'rhythm', 'freetime', 'children'], perfect: 5, good: 2, worst: -4, twist: true, memo: 'An old saying is going around: <b>a calm hand can steady a fire through the longest shift.</b>' }
    ],
    BRIDES: ['Anika', 'Farzana', 'Moushumi', 'Nusrat', 'Ruma', 'Shaila', 'Tania', 'Sharmin', 'Lopa', 'Mitali', 'Rehana', 'Jhuma', 'Sadia', 'Purnima', 'Nilufar', 'Bithi', 'Keya', 'Dilara', 'Shirin', 'Ishrat', 'Oishi', 'Parveen', 'Rupa', 'Tahmina', 'Mim', 'Shathi', 'Jui', 'Nadia', 'Rima', 'Poly', 'Sumi', 'Lamia', 'Trisha', 'Bonna', 'Kakoli', 'Mukta', 'Shimu', 'Tuli', 'Labonno', 'Nodi'],
    GROOMS: ['Arif', 'Babul', 'Dipu', 'Faisal', 'Habib', 'Imran', 'Jamal', 'Kamrul', 'Liton', 'Masud', 'Nayeem', 'Polash', 'Rakib', 'Sajib', 'Tarek', 'Uttam', 'Wasim', 'Zahid', 'Shafiq', 'Rony', 'Mizan', 'Anwar', 'Biplob', 'Tuhin', 'Shuvo', 'Ripon', 'Joy', 'Mamun', 'Sohel', 'Tanvir', 'Rubel', 'Milon', 'Emon', 'Sagor', 'Khokon', 'Nahid', 'Ovi', 'Badal', 'Shanto', 'Rasel'],
    SURNAMES: ['Chowdhury', 'Sarkar', 'Khan', 'Mondal', 'Talukdar', 'Biswas', 'Majumdar', 'Munshi', 'Sikdar', 'Bhuiyan', 'Pramanik', 'Mallik'],
    TEXT: {
      temperament: {
        fiery: ['Quick to anger, quick to forgive', 'Speaks loudly, never backs down', 'Argues first, thinks later', 'Slams doors, then says sorry', 'Says exactly what they feel', 'Cannot let an insult pass'],
        calm: ['Patient, rarely raises their voice', 'Listens first and speaks last', 'Quiet, steady, hard to upset', 'Thinks for a day before replying', 'The one who ends family quarrels', 'Never seen in a hurry'],
        playful: ['Turns everything into a joke', 'Always teasing, always laughing', 'Cannot sit through a serious talk', 'Does impressions of the neighbours', 'Laughs at funerals, by accident', 'Hides sweets and denies it']
      },
      profession: {
        demanding: ['Surgeon, on call most nights', 'Trial lawyer, home after ten', 'Factory manager, six long shifts', 'Reporter, called out at any hour', 'Ship engineer, away for weeks', 'Police inspector, no fixed days off', 'Nurse, double shifts', 'Site engineer, always travelling'],
        flexible: ['Freelance designer, sets own hours', 'Home tutor, afternoons only', 'Shopkeeper, shop below the house', 'Tailor, works from home', 'Librarian, home by four', 'Potter, sells at weekend markets', 'Translator, works at the kitchen table', 'Music teacher, four short days']
      },
      family: {
        close: ['Wants to live with the parents', 'Will not leave the family house', 'Eats with all the cousins nightly', 'Wants grandparents under one roof', 'Hopes for one big shared kitchen'],
        independent: ['Wants a separate home, just two', 'Moved out young, likes the distance', 'Visits relatives only on holidays', 'Wants a flat in another city', 'Needs a door that locks']
      },
      money: {
        saver: ['Writes down every coin spent', 'Has saved since the first job', 'Repairs things, never replaces them', 'Keeps a locked box for bad years'],
        spender: ['Buys the best or nothing', 'Salary is gone by the tenth', 'Loves new clothes and new phones', 'Never looks at the price'],
        giver: ['Lends to anyone who asks', 'Pays for the whole table', 'Sends half the salary to relatives', 'Cannot pass a beggar without giving']
      },
      rhythm: {
        early: ['Up before the first prayer call', 'Walks at dawn, asleep by nine', 'Best work done before breakfast', 'Has tea while the street sleeps'],
        late: ['Awake long past midnight', 'Never speaks before noon', 'Cooks at eleven at night', 'Reads until the birds start']
      },
      freetime: {
        quiet: ['Books and an empty room', 'Tends plants on the roof', 'Sews and listens to the radio', 'Fishes alone for hours'],
        social: ['House is always full of friends', 'Never misses a wedding', 'Runs the neighbourhood club', 'Plays cards with ten people'],
        travel: ['On a bus every holiday', 'Has slept in forty districts', 'Hikes the hills each winter', 'Keeps a bag packed']
      },
      children: { yes: ['Wants children', 'Has already chosen baby names', 'Dreams of a loud, full house'], no: ['Does not want children', 'Is sure: no children'], unsure: ['Undecided about children', 'Children? "Ask me later"'] },
      hometown: ['Sylhet', 'Khulna', 'Rajshahi', 'Barishal', 'Bogura', 'Cumilla', 'Jashore', 'Rangpur', 'Dhaka', 'Chattogram', 'Mymensingh', 'Pabna'],
      education: ['Physics degree', 'Left school at sixteen', 'Fine arts college', 'Commerce degree', 'Bengali literature', 'Evening technical school', 'Law degree', 'Nursing diploma', 'History, unfinished', 'Two master\'s degrees'],
      siblings: ['Only child', 'Eldest of four', 'Youngest of six', 'One twin brother', 'Two older sisters', 'Middle of three', 'One younger brother', 'Five sisters'],
      food: ['Hilsa with mustard', 'Beef tehari', 'Sour green mango', 'Fuchka, extra spicy', 'Rice pudding', 'Lentils and egg', 'Pitha in winter', 'Mutton biryani', 'Dried fish curry', 'Tea with too much sugar']
    },
    // What a person may ask for in a partner. Always checkable on the partner's CV.
    WISHES: {
      temperament: { fiery: ['Someone who argues back', 'Someone bold and loud'], calm: ['Someone calm and patient', 'A quiet, steady person'], playful: ['Someone who makes me laugh', 'Someone who is never too serious'] },
      profession: { demanding: ['Someone with a big, busy career', 'Someone devoted to their job'], flexible: ['Someone who is home in the evenings', 'Someone with time for me'] },
      age: { near: ['No more than five years between us'], older: ['At least five years older than me'], younger: ['At least five years younger than me'] },
      family: { close: ['Someone who will live with my family'], independent: ['Someone who wants our own separate home'] },
      money: { saver: ['Someone careful with money'], spender: ['Someone who enjoys spending'], giver: ['Someone generous to others'] },
      rhythm: { early: ['An early riser'], late: ['Someone who stays up late'] },
      freetime: { quiet: ['Someone who enjoys quiet days'], social: ['Someone with many friends'], travel: ['Someone who loves to travel'] },
      children: { yes: ['Someone who wants children'], no: ['Someone who does not want children'] }
    },
    NEWS: {
      temperament: { 1: ['The neighbours say one look between them settles most things.', 'Their moods seem to fit together.'], 0: ['They are polite with each other. Still learning.'], '-1': ['Small talks keep turning into bad evenings.', 'Neither can bear the way the other reacts.'] },
      profession: { 1: ['However late one of them returns, somebody has left a light on.'], 0: ['Their days are easy and a little slow.'], '-1': ['Both come home exhausted, on different days.', 'The house stands empty most of the week.'] },
      rhythm: { 1: ['They put the lamp out at the same time.'], 0: ['The nights are quiet.'], '-1': ['One of them wakes just as the other falls asleep.'] },
      family: { 1: ['They agreed where home is without discussing it.'], 0: ['Home is quiet.'], '-1': ['They still cannot agree whose roof to sleep under.'] },
      money: { 1: ['They never seem to argue at the market.'], 0: ['The accounts are a mess, but nobody minds.'], '-1': ['There was shouting over a receipt.'] },
      age: { 1: ['They hum the same old songs.'], 0: ['They tease each other about their school days.'], '-1': ['They keep remembering two different worlds.'] },
      freetime: { 1: ['They came back from the holiday closer than they left.'], 0: ['They spend holidays however it happens.'], '-1': ['Every holiday, one of them ends up miserable.'] },
      children: { 1: ['They talk about the future in the same voice.'], 0: ['They have left one question for later.'], '-1': ['One of them brought up the empty room. The other left the table.'] },
      quiet: ['No news, which is good news.', 'Seen walking together by the river.', 'They sent sweets to the neighbours.']
    }
  };
  if (typeof module !== 'undefined') module.exports = DATA; else root.PM_DATA = DATA;
})(this);
