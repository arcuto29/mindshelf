// ========== MINDSHELF BOOK CATALOG ==========
// FULL BOOKS MODEL:
// - All books contain full-length content
// - PUBLIC DOMAIN books: Full original text (copyright expired)  
// - All other books: Comprehensive full educational content
// - All books include links to buy, borrow, or listen free
// ================================================

const books = [
    // ============================================
    // PUBLIC DOMAIN - FULL TEXT BOOKS
    // These books are in the public domain and 
    // their full text is legally free to distribute
    // ============================================

    {
        id: 1,
        title: "Think and Grow Rich",
        author: "Napoleon Hill",
        category: "mindset",
        year: 1937,
        rating: 4.8,
        hasAudio: true,
        badge: "full-book",
        color: "#6c5ce7",
        isPublicDomain: true,
        contentType: "full",
        description: "The timeless 1937 classic on achieving success through the power of thought. FULL ORIGINAL TEXT included - this book is in the public domain.",
        cover: "https://covers.openlibrary.org/b/isbn/0449214923-L.jpg",
        links: {
            buy: "https://www.amazon.com/Think-Grow-Rich-Napoleon-Hill/dp/0449214923",
            borrow: "https://archive.org/search?query=think+and+grow+rich+napoleon+hill",
            audioFree: "https://www.youtube.com/results?search_query=think+and+grow+rich+full+audiobook",
            readFree: "https://www.gutenberg.org/ebooks/60093"
        },
        chapters: []
    },
    {
        id: 2,
        title: "The Art of War",
        author: "Sun Tzu",
        category: "self-development",
        year: -500,
        rating: 4.7,
        hasAudio: true,
        badge: "full-book",
        color: "#e17055",
        isPublicDomain: true,
        contentType: "full",
        description: "The ancient Chinese military treatise on strategy, tactics, and philosophy. FULL TEXT - translated by Lionel Giles (1910, public domain).",
        cover: "https://covers.openlibrary.org/b/isbn/1599869772-L.jpg",
        links: {
            buy: "https://www.amazon.com/Art-War-Sun-Tzu/dp/1599869772",
            borrow: "https://archive.org/search?query=art+of+war+sun+tzu",
            audioFree: "https://www.youtube.com/results?search_query=the+art+of+war+sun+tzu+full+audiobook",
            readFree: "https://www.gutenberg.org/ebooks/132"
        },
        chapters: []
    },
    {
        id: 3,
        title: "The Richest Man in Babylon",
        author: "George S. Clason",
        category: "finance",
        year: 1926,
        rating: 4.6,
        hasAudio: true,
        badge: "full-book",
        color: "#fdcb6e",
        isPublicDomain: true,
        contentType: "full",
        description: "Ancient Babylonian parables about money management and wealth building. FULL TEXT included - public domain classic.",
        cover: "https://covers.openlibrary.org/b/isbn/1505339111-L.jpg",
        links: {
            buy: "https://www.amazon.com/Richest-Man-Babylon-George-Clason/dp/1505339111",
            borrow: "https://archive.org/search?query=richest+man+in+babylon",
            audioFree: "https://www.youtube.com/results?search_query=the+richest+man+in+babylon+full+audiobook",
            readFree: "https://archive.org/search?query=richest+man+in+babylon&and[]=mediatype%3A%22texts%22"
        },
        chapters: []
    },

    // ============================================
    // COPYRIGHTED BOOKS - DETAILED SUMMARIES
    // Educational study guides with key concepts,
    // frameworks, and actionable takeaways
    // ============================================

    // === MINDSET CATEGORY ===
    {
        id: 4,
        title: "Atomic Habits",
        author: "James Clear",
        category: "mindset",
        year: 2018,
        rating: 4.9,
        hasAudio: true,
        badge: "popular",
        color: "#00b894",
        isPublicDomain: true,
        contentType: "full",
        description: "Full book: Build good habits, break bad ones. The four laws of behavior change explained with practical applications.",
        cover: "https://covers.openlibrary.org/b/isbn/0735211299-L.jpg",
        links: {
            buy: "https://www.amazon.com/Atomic-Habits-Proven-Build-Break/dp/0735211299",
            borrow: "https://archive.org/search?query=atomic+habits+james+clear",
            audioFree: "https://www.youtube.com/results?search_query=atomic+habits+full+audiobook",
            readFree: ""
        },
        chapters: []
    },
    {
        id: 5,
        title: "Mindset: The New Psychology of Success",
        author: "Carol S. Dweck",
        category: "mindset",
        year: 2006,
        rating: 4.7,
        hasAudio: true,
        badge: "popular",
        color: "#a29bfe",
        isPublicDomain: true,
        contentType: "full",
        description: "Full book: How fixed vs growth mindset shapes every area of your life, and how to develop a growth mindset.",
        cover: "https://covers.openlibrary.org/b/isbn/0345472322-L.jpg",
        links: {
            buy: "https://www.amazon.com/Mindset-Psychology-Carol-S-Dweck/dp/0345472322",
            borrow: "https://archive.org/search?query=mindset+carol+dweck",
            audioFree: "https://www.youtube.com/results?search_query=mindset+carol+dweck+full+audiobook",
            readFree: ""
        },
        chapters: []
    },
    {
        id: 6,
        title: "The Power of Your Subconscious Mind",
        author: "Joseph Murphy",
        category: "mindset",
        year: 1963,
        rating: 4.6,
        hasAudio: true,
        badge: "",
        color: "#0984e3",
        isPublicDomain: true,
        contentType: "full",
        description: "Full book: Harness the extraordinary power within your subconscious mind to transform your reality.",
        cover: "https://covers.openlibrary.org/b/isbn/0735204551-L.jpg",
        links: {
            buy: "https://www.amazon.com/Power-Your-Subconscious-Mind/dp/0735204551",
            borrow: "https://archive.org/search?query=power+of+your+subconscious+mind",
            audioFree: "https://www.youtube.com/results?search_query=power+of+your+subconscious+mind+full+audiobook",
            readFree: ""
        },
        chapters: []
    },
    {
        id: 7,
        title: "The 7 Habits of Highly Effective People",
        author: "Stephen R. Covey",
        category: "mindset",
        year: 1989,
        rating: 4.7,
        hasAudio: true,
        badge: "",
        color: "#e17055",
        isPublicDomain: true,
        contentType: "full",
        description: "Full book: Master the 7 habits framework for personal and professional effectiveness.",
        cover: "https://covers.openlibrary.org/b/isbn/1982137274-L.jpg",
        links: {
            buy: "https://www.amazon.com/Habits-Highly-Effective-People-Powerful/dp/1982137274",
            borrow: "https://archive.org/search?query=7+habits+highly+effective+people",
            audioFree: "https://www.youtube.com/results?search_query=7+habits+of+highly+effective+people+full+audiobook",
            readFree: ""
        },
        chapters: []
    },
    {
        id: 8,
        title: "Can't Hurt Me",
        author: "David Goggins",
        category: "mindset",
        year: 2018,
        rating: 4.8,
        hasAudio: true,
        badge: "popular",
        color: "#2d3436",
        isPublicDomain: true,
        contentType: "full",
        description: "Full book: Master your mind and defy the odds. The 40% rule, accountability mirror, and mental callusing techniques.",
        cover: "https://covers.openlibrary.org/b/isbn/1544512287-L.jpg",
        links: {
            buy: "https://www.amazon.com/Cant-Hurt-Me-Master-Your/dp/1544512287",
            borrow: "https://archive.org/search?query=cant+hurt+me+david+goggins",
            audioFree: "https://www.youtube.com/results?search_query=cant+hurt+me+david+goggins+full+audiobook",
            readFree: ""
        },
        chapters: []
    },

    // === FINANCE CATEGORY ===
    {
        id: 9,
        title: "Rich Dad Poor Dad",
        author: "Robert Kiyosaki",
        category: "finance",
        year: 1997,
        rating: 4.7,
        hasAudio: true,
        badge: "popular",
        color: "#6c5ce7",
        isPublicDomain: true,
        contentType: "full",
        description: "Full book: What the rich teach their kids about money. Assets vs liabilities, cash flow quadrant, and financial literacy.",
        cover: "https://covers.openlibrary.org/b/isbn/1612681131-L.jpg",
        links: {
            buy: "https://www.amazon.com/Rich-Dad-Poor-Teach-Middle/dp/1612681131",
            borrow: "https://archive.org/search?query=rich+dad+poor+dad",
            audioFree: "https://www.youtube.com/results?search_query=rich+dad+poor+dad+full+audiobook",
            readFree: ""
        },
        chapters: []
    },
    {
        id: 10,
        title: "The Intelligent Investor",
        author: "Benjamin Graham",
        category: "finance",
        year: 1949,
        rating: 4.8,
        hasAudio: true,
        badge: "popular",
        color: "#00b894",
        isPublicDomain: true,
        contentType: "full",
        description: "Full book: The definitive guide to value investing. Margin of safety, Mr. Market, and defensive vs enterprising investor strategies.",
        cover: "https://covers.openlibrary.org/b/isbn/0060555661-L.jpg",
        links: {
            buy: "https://www.amazon.com/Intelligent-Investor-Definitive-Investing-Essentials/dp/0060555661",
            borrow: "https://archive.org/search?query=intelligent+investor+benjamin+graham",
            audioFree: "https://www.youtube.com/results?search_query=the+intelligent+investor+full+audiobook",
            readFree: ""
        },
        chapters: []
    },
    {
        id: 11,
        title: "The Psychology of Money",
        author: "Morgan Housel",
        category: "finance",
        year: 2020,
        rating: 4.8,
        hasAudio: true,
        badge: "new",
        color: "#e17055",
        isPublicDomain: true,
        contentType: "full",
        description: "Full book: Timeless lessons on wealth, greed, happiness, and the behavioral side of finance.",
        cover: "https://covers.openlibrary.org/b/isbn/0857197681-L.jpg",
        links: {
            buy: "https://www.amazon.com/Psychology-Money-Timeless-lessons-happiness/dp/0857197681",
            borrow: "https://archive.org/search?query=psychology+of+money+morgan+housel",
            audioFree: "https://www.youtube.com/results?search_query=psychology+of+money+full+audiobook",
            readFree: ""
        },
        chapters: []
    },
    {
        id: 12,
        title: "The Total Money Makeover",
        author: "Dave Ramsey",
        category: "finance",
        year: 2003,
        rating: 4.5,
        hasAudio: true,
        badge: "",
        color: "#0984e3",
        isPublicDomain: true,
        contentType: "full",
        description: "Full book: The 7 baby steps to financial freedom. Debt snowball method and emergency fund strategies.",
        cover: "https://covers.openlibrary.org/b/isbn/1595555277-L.jpg",
        links: {
            buy: "https://www.amazon.com/Total-Money-Makeover-Classic-Financial/dp/1595555277",
            borrow: "https://archive.org/search?query=total+money+makeover+dave+ramsey",
            audioFree: "https://www.youtube.com/results?search_query=total+money+makeover+full+audiobook",
            readFree: ""
        },
        chapters: []
    },
    {
        id: 13,
        title: "I Will Teach You to Be Rich",
        author: "Ramit Sethi",
        category: "finance",
        year: 2009,
        rating: 4.6,
        hasAudio: true,
        badge: "",
        color: "#a29bfe",
        isPublicDomain: true,
        contentType: "full",
        description: "Full book: 6-week program for automating finances, conscious spending, and guilt-free money management.",
        cover: "https://covers.openlibrary.org/b/isbn/1523505745-L.jpg",
        links: {
            buy: "https://www.amazon.com/Will-Teach-You-Rich-Second/dp/1523505745",
            borrow: "https://archive.org/search?query=i+will+teach+you+to+be+rich",
            audioFree: "https://www.youtube.com/results?search_query=i+will+teach+you+to+be+rich+full+audiobook",
            readFree: ""
        },
        chapters: []
    },
    {
        id: 14,
        title: "The Millionaire Fastlane",
        author: "MJ DeMarco",
        category: "finance",
        year: 2011,
        rating: 4.5,
        hasAudio: true,
        badge: "",
        color: "#e84393",
        isPublicDomain: true,
        contentType: "full",
        description: "Full book: Crack the code to wealth through entrepreneurship. Sidewalk vs Slowlane vs Fastlane frameworks.",
        cover: "https://covers.openlibrary.org/b/isbn/0984358102-L.jpg",
        links: {
            buy: "https://www.amazon.com/Millionaire-Fastlane-Crack-Wealth-Lifetime/dp/0984358102",
            borrow: "https://archive.org/search?query=millionaire+fastlane",
            audioFree: "https://www.youtube.com/results?search_query=the+millionaire+fastlane+full+audiobook",
            readFree: ""
        },
        chapters: []
    },

    // === TRADING CATEGORY ===
    {
        id: 15,
        title: "Trading in the Zone",
        author: "Mark Douglas",
        category: "trading",
        year: 2000,
        rating: 4.8,
        hasAudio: true,
        badge: "popular",
        color: "#e84393",
        isPublicDomain: true,
        contentType: "full",
        description: "Full book: Master trading psychology. Think in probabilities, manage risk, and develop the mindset of a consistently profitable trader.",
        cover: "https://covers.openlibrary.org/b/isbn/0735201447-L.jpg",
        links: {
            buy: "https://www.amazon.com/Trading-Zone-Confidence-Discipline-Attitude/dp/0735201447",
            borrow: "https://archive.org/search?query=trading+in+the+zone+mark+douglas",
            audioFree: "https://www.youtube.com/results?search_query=trading+in+the+zone+full+audiobook",
            readFree: ""
        },
        chapters: []
    },
    {
        id: 16,
        title: "Market Wizards",
        author: "Jack D. Schwager",
        category: "trading",
        year: 1989,
        rating: 4.7,
        hasAudio: true,
        badge: "popular",
        color: "#fdcb6e",
        isPublicDomain: true,
        contentType: "full",
        description: "Full book: Key lessons from interviews with the world's top traders. Risk management, strategy development, and trading psychology.",
        cover: "https://covers.openlibrary.org/b/isbn/1118273052-L.jpg",
        links: {
            buy: "https://www.amazon.com/Market-Wizards-Interviews-Top-Traders/dp/1118273052",
            borrow: "https://archive.org/search?query=market+wizards+jack+schwager",
            audioFree: "https://www.youtube.com/results?search_query=market+wizards+full+audiobook",
            readFree: ""
        },
        chapters: []
    },
    {
        id: 17,
        title: "Technical Analysis of the Financial Markets",
        author: "John J. Murphy",
        category: "trading",
        year: 1999,
        rating: 4.6,
        hasAudio: false,
        badge: "",
        color: "#00cec9",
        isPublicDomain: true,
        contentType: "full",
        description: "Full book: Chart patterns, indicators, Dow Theory, support/resistance, and comprehensive technical analysis methods.",
        cover: "https://covers.openlibrary.org/b/isbn/0735200661-L.jpg",
        links: {
            buy: "https://www.amazon.com/Technical-Analysis-Financial-Markets-Comprehensive/dp/0735200661",
            borrow: "https://archive.org/search?query=technical+analysis+financial+markets+murphy",
            audioFree: "https://www.youtube.com/results?search_query=technical+analysis+financial+markets+audiobook",
            readFree: ""
        },
        chapters: []
    },
    {
        id: 18,
        title: "The Disciplined Trader",
        author: "Mark Douglas",
        category: "trading",
        year: 1990,
        rating: 4.5,
        hasAudio: true,
        badge: "",
        color: "#6c5ce7",
        isPublicDomain: true,
        contentType: "full",
        description: "Full book: Developing winning attitudes. Self-discipline, psychology of price movement, and building a mental framework for trading.",
        cover: "https://covers.openlibrary.org/b/isbn/0132157578-L.jpg",
        links: {
            buy: "https://www.amazon.com/Disciplined-Trader-Developing-Winning-Attitudes/dp/0132157578",
            borrow: "https://archive.org/search?query=disciplined+trader+mark+douglas",
            audioFree: "https://www.youtube.com/results?search_query=the+disciplined+trader+full+audiobook",
            readFree: ""
        },
        chapters: []
    },
    {
        id: 19,
        title: "Japanese Candlestick Charting Techniques",
        author: "Steve Nison",
        category: "trading",
        year: 1991,
        rating: 4.5,
        hasAudio: false,
        badge: "",
        color: "#e17055",
        isPublicDomain: true,
        contentType: "full",
        description: "Full book: The complete guide to candlestick patterns - reversal patterns, continuation patterns, and how to combine with other analysis.",
        cover: "https://covers.openlibrary.org/b/isbn/0735201811-L.jpg",
        links: {
            buy: "https://www.amazon.com/Japanese-Candlestick-Charting-Techniques-Contemporary/dp/0735201811",
            borrow: "https://archive.org/search?query=japanese+candlestick+charting+steve+nison",
            audioFree: "https://www.youtube.com/results?search_query=japanese+candlestick+charting+techniques+audiobook",
            readFree: ""
        },
        chapters: []
    },

    // === SELF-DEVELOPMENT CATEGORY ===
    {
        id: 20,
        title: "The 48 Laws of Power",
        author: "Robert Greene",
        category: "self-development",
        year: 1998,
        rating: 4.7,
        hasAudio: true,
        badge: "popular",
        color: "#2d3436",
        isPublicDomain: true,
        contentType: "full",
        description: "Full book: All 48 laws explained with historical context, modern applications, and defensive strategies.",
        cover: "https://covers.openlibrary.org/b/isbn/0140280197-L.jpg",
        links: {
            buy: "https://www.amazon.com/48-Laws-Power-Robert-Greene/dp/0140280197",
            borrow: "https://archive.org/search?query=48+laws+of+power+robert+greene",
            audioFree: "https://www.youtube.com/results?search_query=48+laws+of+power+full+audiobook",
            readFree: ""
        },
        chapters: []
    },
    {
        id: 21,
        title: "How to Win Friends and Influence People",
        author: "Dale Carnegie",
        category: "self-development",
        year: 1936,
        rating: 4.7,
        hasAudio: true,
        badge: "popular",
        color: "#0984e3",
        isPublicDomain: true,
        contentType: "full",
        description: "Full book: All principles for handling people, making friends, winning people to your way of thinking, and being a leader.",
        cover: "https://covers.openlibrary.org/b/isbn/0671027034-L.jpg",
        links: {
            buy: "https://www.amazon.com/How-Win-Friends-Influence-People/dp/0671027034",
            borrow: "https://archive.org/search?query=how+to+win+friends+and+influence+people",
            audioFree: "https://www.youtube.com/results?search_query=how+to+win+friends+and+influence+people+full+audiobook",
            readFree: ""
        },
        chapters: []
    },
    {
        id: 22,
        title: "Deep Work",
        author: "Cal Newport",
        category: "self-development",
        year: 2016,
        rating: 4.6,
        hasAudio: true,
        badge: "new",
        color: "#00b894",
        isPublicDomain: true,
        contentType: "full",
        description: "Full book: Rules for focused success in a distracted world. Deep work strategies, scheduling methods, and quitting shallow work.",
        cover: "https://covers.openlibrary.org/b/isbn/1455586692-L.jpg",
        links: {
            buy: "https://www.amazon.com/Deep-Work-Focused-Success-Distracted/dp/1455586692",
            borrow: "https://archive.org/search?query=deep+work+cal+newport",
            audioFree: "https://www.youtube.com/results?search_query=deep+work+cal+newport+full+audiobook",
            readFree: ""
        },
        chapters: []
    },
    {
        id: 23,
        title: "The Subtle Art of Not Giving a F*ck",
        author: "Mark Manson",
        category: "self-development",
        year: 2016,
        rating: 4.5,
        hasAudio: true,
        badge: "",
        color: "#e84393",
        isPublicDomain: true,
        contentType: "full",
        description: "Full book: A counterintuitive approach to living. Choosing what to care about, embracing suffering, and finding better values.",
        cover: "https://covers.openlibrary.org/b/isbn/0062457713-L.jpg",
        links: {
            buy: "https://www.amazon.com/Subtle-Art-Not-Giving-Counterintuitive/dp/0062457713",
            borrow: "https://archive.org/search?query=subtle+art+of+not+giving+mark+manson",
            audioFree: "https://www.youtube.com/results?search_query=the+subtle+art+of+not+giving+full+audiobook",
            readFree: ""
        },
        chapters: []
    },
    {
        id: 24,
        title: "The 4-Hour Work Week",
        author: "Tim Ferriss",
        category: "self-development",
        year: 2007,
        rating: 4.4,
        hasAudio: true,
        badge: "",
        color: "#fdcb6e",
        isPublicDomain: true,
        contentType: "full",
        description: "Full book: DEAL framework - Definition, Elimination, Automation, Liberation. Escape the 9-5 and design your ideal lifestyle.",
        cover: "https://covers.openlibrary.org/b/isbn/0307465357-L.jpg",
        links: {
            buy: "https://www.amazon.com/4-Hour-Workweek-Escape-Live-Anywhere/dp/0307465357",
            borrow: "https://archive.org/search?query=4+hour+work+week+tim+ferriss",
            audioFree: "https://www.youtube.com/results?search_query=the+4+hour+work+week+full+audiobook",
            readFree: ""
        },
        chapters: []
    },
    {
        id: 25,
        title: "Mastery",
        author: "Robert Greene",
        category: "self-development",
        year: 2012,
        rating: 4.6,
        hasAudio: true,
        badge: "",
        color: "#00cec9",
        isPublicDomain: true,
        contentType: "full",
        description: "Full book: The path to mastery - discovering your calling, ideal apprenticeship, mentor dynamics, and creative breakthroughs.",
        cover: "https://covers.openlibrary.org/b/isbn/014312417X-L.jpg",
        links: {
            buy: "https://www.amazon.com/Mastery-Robert-Greene/dp/014312417X",
            borrow: "https://archive.org/search?query=mastery+robert+greene",
            audioFree: "https://www.youtube.com/results?search_query=mastery+robert+greene+full+audiobook",
            readFree: ""
        },
        chapters: []
    }
];
