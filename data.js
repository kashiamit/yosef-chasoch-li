/* יוסף חסוך לי — מאגר מוצרים, רשתות וערים (נתוני הדגמה) */

const CATEGORIES = {
  dairy: "מוצרי חלב וביצים", bakery: "לחם ומאפים", snacks: "חטיפים ומתוקים", drinks: "משקאות",
  pantry: "מזווה", meat: "בשר ועוף", frozen: "קפואים", cleaning: "ניקיון", hygiene: "טואלטיקה", baby: "תינוקות",
};

// qty = כמות במוצר ביחידת ההשוואה (unit). base = מחיר בסיס משוער בשקלים.
const CATALOG = [
  // מוצרי חלב וביצים
  {code:"7290000066318", name:"חלב טרי 3% בקרטון", brand:"תנובה", size:"1 ליטר", unit:"ליטר", qty:1, base:7.1, emoji:"🥛", cat:"dairy", tags:"חלב"},
  {code:"7290000066325", name:"חלב טרי 1% בקרטון", brand:"טרה", size:"1 ליטר", unit:"ליטר", qty:1, base:7.0, emoji:"🥛", cat:"dairy", tags:"חלב דל"},
  {code:"7290004131074", name:"גבינה לבנה 5%", brand:"תנובה", size:"250 גרם", unit:"100 גרם", qty:2.5, base:5.9, emoji:"🧀", cat:"dairy", tags:"גבינה"},
  {code:"7290000072753", name:"קוטג׳ 5%", brand:"תנובה", size:"250 גרם", unit:"100 גרם", qty:2.5, base:6.2, emoji:"🥣", cat:"dairy", tags:"קוטג גבינה"},
  {code:"7290000072760", name:"קוטג׳ 5%", brand:"שטראוס", size:"250 גרם", unit:"100 גרם", qty:2.5, base:5.9, emoji:"🥣", cat:"dairy", tags:"קוטג גבינה"},
  {code:"7290000077123", name:"גבינה צהובה פרוסה 28%", brand:"עמק", size:"200 גרם", unit:"100 גרם", qty:2, base:14.9, emoji:"🧀", cat:"dairy", tags:"גבינה צהובה"},
  {code:"7290000077130", name:"גבינה צהובה פרוסה 22%", brand:"גד", size:"200 גרם", unit:"100 גרם", qty:2, base:13.5, emoji:"🧀", cat:"dairy", tags:"גבינה צהובה"},
  {code:"7290000282028", name:"יוגורט ביו 3%", brand:"דנונה", size:"4×150 גרם", unit:"100 גרם", qty:6, base:12.5, emoji:"🍶", cat:"dairy", tags:"יוגורט"},
  {code:"7290000082011", name:"שמנת חמוצה 15%", brand:"תנובה", size:"200 מ״ל", unit:"100 מ״ל", qty:2, base:4.9, emoji:"🥛", cat:"dairy", tags:"שמנת"},
  {code:"7290000083018", name:"חמאה", brand:"תנובה", size:"200 גרם", unit:"100 גרם", qty:2, base:9.9, emoji:"🧈", cat:"dairy", tags:"חמאה"},
  {code:"7290011498665", name:"ביצים L", brand:"משק", size:"12 יחידות", unit:"ביצה", qty:12, base:13.9, emoji:"🥚", cat:"dairy", tags:"ביצים"},
  {code:"7290011498672", name:"ביצים M", brand:"משק", size:"12 יחידות", unit:"ביצה", qty:12, base:12.5, emoji:"🥚", cat:"dairy", tags:"ביצים"},
  // לחם ומאפים
  {code:"7290000171173", name:"לחם אחיד פרוס", brand:"אנג׳ל", size:"750 גרם", unit:"100 גרם", qty:7.5, base:7.2, emoji:"🍞", cat:"bakery", tags:"לחם"},
  {code:"7290000171180", name:"לחם אחיד פרוס", brand:"ברמן", size:"750 גרם", unit:"100 גרם", qty:7.5, base:7.2, emoji:"🍞", cat:"bakery", tags:"לחם"},
  {code:"7290000172019", name:"לחם מחיטה מלאה", brand:"אנג׳ל", size:"750 גרם", unit:"100 גרם", qty:7.5, base:13.9, emoji:"🍞", cat:"bakery", tags:"לחם מלא"},
  {code:"7290000173016", name:"פיתות", brand:"אנג׳ל", size:"10 יחידות", unit:"פיתה", qty:10, base:9.9, emoji:"🫓", cat:"bakery", tags:"פיתה"},
  {code:"7290000174013", name:"חלה מתוקה", brand:"ברמן", size:"500 גרם", unit:"100 גרם", qty:5, base:10.9, emoji:"🥖", cat:"bakery", tags:"חלה שבת"},
  // חטיפים ומתוקים
  {code:"7290000068459", name:"במבה", brand:"אסם", size:"80 גרם", unit:"100 גרם", qty:0.8, base:5.5, emoji:"🥜", cat:"snacks", tags:"חטיף"},
  {code:"7290000068466", name:"במבה מארז", brand:"אסם", size:"10×25 גרם", unit:"100 גרם", qty:2.5, base:14.9, emoji:"🥜", cat:"snacks", tags:"חטיף מארז"},
  {code:"7290000068473", name:"ביסלי גריל", brand:"אסם", size:"70 גרם", unit:"100 גרם", qty:0.7, base:5.5, emoji:"🍟", cat:"snacks", tags:"חטיף"},
  {code:"7290000069012", name:"צ׳יפס תפוצ׳יפס", brand:"עלית", size:"50 גרם", unit:"100 גרם", qty:0.5, base:4.9, emoji:"🥔", cat:"snacks", tags:"חטיף צ׳יפס"},
  {code:"7290000300351", name:"שוקולד חלב", brand:"עלית", size:"100 גרם", unit:"100 גרם", qty:1, base:6.9, emoji:"🍫", cat:"snacks", tags:"שוקולד ממתק"},
  {code:"7290000301013", name:"וופל לימון", brand:"מן", size:"500 גרם", unit:"100 גרם", qty:5, base:12.9, emoji:"🧇", cat:"snacks", tags:"עוגיות וופל"},
  {code:"7290000302010", name:"עוגיות חמאה", brand:"אסם", size:"400 גרם", unit:"100 גרם", qty:4, base:11.9, emoji:"🍪", cat:"snacks", tags:"עוגיות"},
  // משקאות
  {code:"5449000000996", name:"קוקה קולה", brand:"קוקה קולה", size:"1.5 ליטר", unit:"ליטר", qty:1.5, base:8.4, emoji:"🥤", cat:"drinks", tags:"קולה שתייה"},
  {code:"5449000001009", name:"קוקה קולה זירו", brand:"קוקה קולה", size:"1.5 ליטר", unit:"ליטר", qty:1.5, base:8.4, emoji:"🥤", cat:"drinks", tags:"קולה שתייה דיאט"},
  {code:"7290008757034", name:"מים מינרליים שישייה", brand:"נביעות", size:"6×1.5 ליטר", unit:"ליטר", qty:9, base:14.9, emoji:"💧", cat:"drinks", tags:"מים שתייה"},
  {code:"7290008757041", name:"מים מינרליים שישייה", brand:"עין גדי", size:"6×1.5 ליטר", unit:"ליטר", qty:9, base:13.9, emoji:"💧", cat:"drinks", tags:"מים שתייה"},
  {code:"7290008758017", name:"מיץ תפוזים טבעי", brand:"פרימור", size:"1 ליטר", unit:"ליטר", qty:1, base:14.9, emoji:"🍊", cat:"drinks", tags:"מיץ"},
  {code:"7290000043609", name:"קפה נמס", brand:"עלית", size:"200 גרם", unit:"100 גרם", qty:2, base:29.9, emoji:"☕", cat:"drinks", tags:"קפה"},
  {code:"7290000043616", name:"קפה טורקי", brand:"עלית", size:"250 גרם", unit:"100 גרם", qty:2.5, base:16.9, emoji:"☕", cat:"drinks", tags:"קפה שחור"},
  {code:"7290000044019", name:"תה ירוק 25 שקיקים", brand:"ויסוצקי", size:"25 שקיקים", unit:"שקיק", qty:25, base:12.9, emoji:"🍵", cat:"drinks", tags:"תה"},
  // מזווה
  {code:"7290000139036", name:"פתיתים אפויים", brand:"אסם", size:"500 גרם", unit:"100 גרם", qty:5, base:6.9, emoji:"🍚", cat:"pantry", tags:"פתיתים פסטה"},
  {code:"8000300147890", name:"ספגטי מס׳ 5", brand:"ברילה", size:"500 גרם", unit:"100 גרם", qty:5, base:7.9, emoji:"🍝", cat:"pantry", tags:"פסטה ספגטי"},
  {code:"7290000140018", name:"ספגטי", brand:"אסם", size:"500 גרם", unit:"100 גרם", qty:5, base:6.5, emoji:"🍝", cat:"pantry", tags:"פסטה ספגטי"},
  {code:"7290000300863", name:"אורז פרסי", brand:"סוגת", size:"1 ק״ג", unit:"ק״ג", qty:1, base:11.9, emoji:"🍚", cat:"pantry", tags:"אורז"},
  {code:"7290000300870", name:"אורז בסמטי", brand:"סוגת", size:"1 ק״ג", unit:"ק״ג", qty:1, base:16.9, emoji:"🍚", cat:"pantry", tags:"אורז"},
  {code:"7290000301018", name:"סוכר לבן", brand:"סוגת", size:"1 ק״ג", unit:"ק״ג", qty:1, base:5.9, emoji:"🧂", cat:"pantry", tags:"סוכר אפייה"},
  {code:"7290000302017", name:"קמח לבן", brand:"שטיבל", size:"1 ק״ג", unit:"ק״ג", qty:1, base:5.5, emoji:"🌾", cat:"pantry", tags:"קמח אפייה"},
  {code:"7290002331124", name:"שמן קנולה", brand:"עץ הזית", size:"1 ליטר", unit:"ליטר", qty:1, base:12.9, emoji:"🫒", cat:"pantry", tags:"שמן"},
  {code:"7290002332015", name:"שמן זית כתית מעולה", brand:"יד מרדכי", size:"750 מ״ל", unit:"100 מ״ל", qty:7.5, base:44.9, emoji:"🫒", cat:"pantry", tags:"שמן זית"},
  {code:"7290000068985", name:"טחינה גולמית", brand:"הנסיך", size:"500 גרם", unit:"100 גרם", qty:5, base:15.9, emoji:"🥫", cat:"pantry", tags:"טחינה"},
  {code:"7290000209371", name:"חומוס מוכן", brand:"צבר", size:"400 גרם", unit:"100 גרם", qty:4, base:9.9, emoji:"🥙", cat:"pantry", tags:"חומוס סלט"},
  {code:"7290000054803", name:"קורנפלקס", brand:"תלמה", size:"750 גרם", unit:"100 גרם", qty:7.5, base:19.9, emoji:"🥣", cat:"pantry", tags:"דגני בוקר"},
  {code:"7290000210018", name:"טונה בשמן", brand:"סטרקיסט", size:"4×160 גרם", unit:"100 גרם", qty:6.4, base:24.9, emoji:"🐟", cat:"pantry", tags:"טונה שימורים"},
  {code:"7290000211015", name:"רסק עגבניות", brand:"פרי ניר", size:"260 גרם", unit:"100 גרם", qty:2.6, base:3.9, emoji:"🍅", cat:"pantry", tags:"רסק שימורים"},
  {code:"7290000212012", name:"תירס מתוק בפחית", brand:"פרי ניר", size:"340 גרם", unit:"100 גרם", qty:3.4, base:5.9, emoji:"🌽", cat:"pantry", tags:"תירס שימורים"},
  // בשר ועוף
  {code:"7290011194246", name:"חזה עוף טרי", brand:"עוף טוב", size:"1 ק״ג", unit:"ק״ג", qty:1, base:44.9, emoji:"🍗", cat:"meat", tags:"עוף"},
  {code:"7290011194253", name:"שניצל עוף טרי", brand:"זוגלובק", size:"1 ק״ג", unit:"ק״ג", qty:1, base:49.9, emoji:"🍗", cat:"meat", tags:"עוף שניצל"},
  {code:"7290011195014", name:"בשר בקר טחון", brand:"אדום אדום", size:"500 גרם", unit:"ק״ג", qty:0.5, base:34.9, emoji:"🥩", cat:"meat", tags:"בשר טחון"},
  {code:"7290011196011", name:"נקניקיות", brand:"זוגלובק", size:"400 גרם", unit:"100 גרם", qty:4, base:15.9, emoji:"🌭", cat:"meat", tags:"נקניקיות"},
  // קפואים
  {code:"7290011197018", name:"שניצל תירס קפוא", brand:"מאמא עוף", size:"750 גרם", unit:"100 גרם", qty:7.5, base:24.9, emoji:"🍗", cat:"frozen", tags:"קפוא שניצל"},
  {code:"7290011198015", name:"אפונה ירוקה קפואה", brand:"סנפרוסט", size:"800 גרם", unit:"100 גרם", qty:8, base:12.9, emoji:"🫛", cat:"frozen", tags:"ירקות קפואים"},
  {code:"7290011199012", name:"גלידה וניל", brand:"נסטלה", size:"1 ליטר", unit:"ליטר", qty:1, base:19.9, emoji:"🍨", cat:"frozen", tags:"גלידה"},
  // ניקיון
  {code:"7290002331995", name:"נייר טואלט 32 גלילים", brand:"לילי", size:"32 גלילים", unit:"גליל", qty:32, base:44.9, emoji:"🧻", cat:"cleaning", tags:"נייר טואלט"},
  {code:"7290002332008", name:"מגבות נייר 6 גלילים", brand:"סנו", size:"6 גלילים", unit:"גליל", qty:6, base:19.9, emoji:"🧻", cat:"cleaning", tags:"מגבות נייר"},
  {code:"7290015350174", name:"נוזל כלים לימון", brand:"פיירי", size:"750 מ״ל", unit:"100 מ״ל", qty:7.5, base:11.9, emoji:"🧴", cat:"cleaning", tags:"כלים"},
  {code:"7290015350181", name:"נוזל כלים", brand:"פרסיל", size:"750 מ״ל", unit:"100 מ״ל", qty:7.5, base:9.9, emoji:"🧴", cat:"cleaning", tags:"כלים"},
  {code:"7290104720550", name:"אבקת כביסה", brand:"אריאל", size:"3 ק״ג", unit:"ק״ג", qty:3, base:49.9, emoji:"🧺", cat:"cleaning", tags:"כביסה"},
  {code:"7290104720567", name:"ג׳ל כביסה", brand:"סנו מקסימה", size:"3 ליטר", unit:"ליטר", qty:3, base:39.9, emoji:"🧺", cat:"cleaning", tags:"כביסה"},
  {code:"7290104721014", name:"אקונומיקה", brand:"סנו", size:"4 ליטר", unit:"ליטר", qty:4, base:14.9, emoji:"🧪", cat:"cleaning", tags:"אקונומיקה ניקוי"},
  // טואלטיקה
  {code:"7290018372008", name:"משחת שיניים", brand:"קולגייט", size:"100 מ״ל", unit:"100 מ״ל", qty:1, base:13.9, emoji:"🪥", cat:"hygiene", tags:"שיניים"},
  {code:"7290018373012", name:"שמפו", brand:"הוואי", size:"700 מ״ל", unit:"100 מ״ל", qty:7, base:19.9, emoji:"🧴", cat:"hygiene", tags:"שמפו שיער"},
  {code:"7290018374019", name:"סבון רחצה", brand:"כף", size:"1 ליטר", unit:"ליטר", qty:1, base:16.9, emoji:"🧼", cat:"hygiene", tags:"סבון"},
  {code:"7290018375016", name:"דאודורנט ספריי", brand:"דאב", size:"150 מ״ל", unit:"100 מ״ל", qty:1.5, base:17.9, emoji:"🧴", cat:"hygiene", tags:"דאודורנט"},
  // תינוקות
  {code:"7290018376013", name:"חיתולים מידה 4", brand:"האגיס", size:"60 יחידות", unit:"חיתול", qty:60, base:69.9, emoji:"👶", cat:"baby", tags:"חיתולים"},
  {code:"7290018376020", name:"חיתולים מידה 4", brand:"פמפרס", size:"58 יחידות", unit:"חיתול", qty:58, base:74.9, emoji:"👶", cat:"baby", tags:"חיתולים"},
  {code:"7290018377010", name:"מגבונים לחים", brand:"טיטולים", size:"3×72", unit:"מגבון", qty:216, base:19.9, emoji:"🧻", cat:"baby", tags:"מגבונים"},
  {code:"7290018378017", name:"תמ״ל שלב 1", brand:"מטרנה", size:"700 גרם", unit:"100 גרם", qty:7, base:64.9, emoji:"🍼", cat:"baby", tags:"תמל מטרנה"},
];

const POPULAR = ["7290000066318","7290011498665","7290000171173","7290000068459","5449000000996","7290002331995","7290000043609","7290011194246","7290000072753","7290018376013"];

// רשתות (שמות בדויים). level = רמת מחירים יחסית, density = הסיכוי לסניף בכל משבצת של כ-3 ק״מ, dealRate = שכיחות מבצעים
const CHAINS = [
  {id:"zol",   name:"זול פלוס",        color:"#e03131", level:0.86, density:0.28, dealRate:0.45, club:"כרטיס זול פלוס"},
  {id:"shuk",  name:"שוק העיר",        color:"#e8590c", level:0.90, density:0.30, dealRate:0.40, club:"מועדון שוק העיר"},
  {id:"kol",   name:"כל בו השכונה",    color:"#1971c2", level:1.00, density:0.40, dealRate:0.35, club:"חברי כל בו"},
  {id:"mega",  name:"מגה מרקט",        color:"#7048e8", level:0.95, density:0.32, dealRate:0.50, club:"מגה קלאב"},
  {id:"teva",  name:"טבע וטעם",        color:"#2f9e44", level:1.12, density:0.20, dealRate:0.35, club:"טעם מועדון"},
  {id:"am",    name:"מעדני עם ישראל",  color:"#c2255c", level:1.06, density:0.25, dealRate:0.30, club:"כרטיס עם"},
  {id:"mini",  name:"מינימרקט 24/7",   color:"#495057", level:1.22, density:0.55, dealRate:0.15, club:null},
  {id:"hesed", name:"מחסני חסד",       color:"#0c8599", level:0.88, density:0.22, dealRate:0.40, club:"חסד פלוס"},
];

const STREETS = ["הרצל","ז׳בוטינסקי","בן גוריון","רוטשילד","ויצמן","העצמאות","הנביאים","יפו","סוקולוב","אבן גבירול","המייסדים","הגפן","התאנה","הרב קוק","בגין","ביאליק","הנשיא","הפלמ״ח","קק״ל","אחד העם","שבזי","הדקל","ההגנה","רמב״ם"];

// ערים לבחירת מיקום ידנית (עובד גם בלי אינטרנט)
const CITIES = [
  ["תל אביב-יפו",32.0853,34.7818],["ירושלים",31.7683,35.2137],["חיפה",32.7940,34.9896],["באר שבע",31.2518,34.7913],
  ["ראשון לציון",31.9730,34.7925],["פתח תקווה",32.0840,34.8878],["אשדוד",31.8044,34.6553],["נתניה",32.3215,34.8532],
  ["חולון",32.0158,34.7874],["בני ברק",32.0807,34.8338],["רמת גן",32.0684,34.8248],["בת ים",32.0132,34.7480],
  ["רחובות",31.8928,34.8113],["אשקלון",31.6688,34.5743],["הרצליה",32.1624,34.8447],["כפר סבא",32.1750,34.9070],
  ["רעננה",32.1848,34.8713],["מודיעין",31.8980,35.0104],["אריאל",32.1061,35.1858],["חדרה",32.4340,34.9196],
  ["אילת",29.5577,34.9519],["טבריה",32.7922,35.5312],["נצרת",32.6996,35.3035],["בית שמש",31.7470,34.9881],
  ["קריית גת",31.6100,34.7642],["עפולה",32.6078,35.2898],["נהריה",33.0058,35.0941],["כרמיאל",32.9190,35.2950],
  ["לוד",31.9510,34.8881],["רמלה",31.9293,34.8656],["ראש העין",32.0956,34.9566],["יבנה",31.8781,34.7383],
];
