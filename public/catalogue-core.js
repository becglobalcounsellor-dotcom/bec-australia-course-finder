const hiddenCourseUniversities = new Set(['The University of Western Australia','The University of Queensland']);
for(let i=rows.length-1;i>=0;i--) if(hiddenCourseUniversities.has(rows[i][1])) rows.splice(i,1);
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const subjects={
 'Construction':/architect|civil|construction|building|urban|planning|property|quantity survey|surveying|infrastructure|landscape|interior|bim|built environment/i,
 'Engineering':/engineering|mechatronic|robotic|electrical|mechanical|aerospace|manufactur|renewable energy/i,
 'Information Technology':/comput|information technolog|information system|software|cyber|network|artificial intelligence|data scien|digital technolog/i,
 'Business':/business|commerce|account|finance|economic|marketing|entrepreneur|supply chain|human resource/i,
 'Business Analytics':/business analytics|data analytics|strategic analytics|business intelligence/i,
 'Management':/management|leadership|project management|human resource|business administration/i,
 'Health':/health|nurs|medical|medicine|public health|pharmacy|dental|midwif|clinical|epidemiolog/i,
 'Allied Health':/occupational therap|physiotherap|social work|psycholog|counsel|speech patholog|dietet|nutrition|radiograph|paramedic|podiatr|optometr/i,
 'Food Science':/food|nutrition|dietetic|culinary/i,
 'Agriculture':/agricultur|agribusiness|horticultur|animal|veterinar|environmental biology/i,
 'Education':/education|teach|TESOL|early childhood/i,
 'Law':/law|legal|criminolog|justice/i,
 'Science':/science|biolog|chemistr|physic|mathemat|biotechnolog/i,
 'Arts & Media':/arts|design|music|communicat|media|journalis|film|writing/i,
 'Environment':/environment|sustainab|climate|ecolog|marine/i,
 'Hospitality & Tourism':/tourism|hospitality|hotel|event management/i
};
const specialties={
 'Swinburne University of Technology|Bachelor of Arts':'Screen Studies and Popular Culture',
 'Swinburne University of Technology|Bachelor of Business':'Business Administration · Management · Marketing',
 'Swinburne University of Technology|Bachelor of Computer Science':'Cyber Security',
 'Swinburne University of Technology|Bachelor of Computer Science (Professional)':'Cyber Security',
 'Swinburne University of Technology|Bachelor of Engineering (Honours)':'Architectural',
 'Swinburne University of Technology|Bachelor of Information and Communication Technology':'Software Technology',
 'Swinburne University of Technology|Bachelor of Media and Communication':'Cinema and Screen Studies · Social Media',
 'Western Sydney University|Bachelor of Business':'Accounting · Applied AI in Business · Applied Finance and FinTech · Business Analytics · Economics · Human Resource Management · International Business · Management · Marketing · Property · Sport Management',
 'Western Sydney University|Bachelor of Engineering (Honours)':'Advanced Manufacturing · Civil · Construction · Electrical · Materials · Mechanical · Robotics and Mechatronics · Sustainability',
 'Western Sydney University|Bachelor of Computer Science':'Artificial Intelligence · Cyber Security · Networked Systems · Systems Programming · Technology Entrepreneurship',
 'Western Sydney University|Master of Engineering':'Civil · Electrical · Environmental · Mechanical · Mechatronic · Telecommunication',
 'Queensland University of Technology|Bachelor of Built Environment (Honours)':'Construction Management and Quantity Surveying · Interior Design · Landscape Architecture · Urban and Regional Planning',
 'Queensland University of Technology|Bachelor of Engineering (Honours)':'Chemical and Sustainable Process · Civil · Computer and Software Systems · Electrical · Mechanical · Mechatronics · Medical',
 'Queensland University of Technology|Bachelor of Business':'Accounting · Economics · Entrepreneurship and Innovation · Finance · Human Resource Management · International Business · Management · Marketing · Strategic Business Analytics'
};
const speciality=r=>specialties[r[1]+'|'+r[0]]||'';
const categories=r=>Object.entries(subjects).filter(([,re])=>re.test(r[0]+' '+speciality(r))).map(([name])=>name);
// Campus-specific designation checked against Home Affairs' designated regional postcodes.
// Keep unknown campuses unclassified until their exact location is verified.
const regionalCampuses=new Set([
 "Deakin University|Geelong Waurn Ponds",
 "Deakin University|Geelong Waterfront",
 "Deakin University|Warrnambool",
 "Federation University Australia|Mt Helen (Ballarat)",
 "Federation University Australia|SMB (Ballarat)",
 "Federation University Australia|Gippsland (Churchill)",
 "Adelaide University|Adelaide City Campus",
 "Adelaide University|Adelaide City Campus East",
 "Adelaide University|Magill",
 "Adelaide University|Mawson Lakes",
 "Adelaide University|Mt Gambier",
 "Adelaide University|Roseworthy Campus",
 "Adelaide University|Waite Campus",
 "Adelaide University|Whyalla",
 "Charles Darwin University|Alice Springs campus",
 "Charles Darwin University|CDU Waterfront Darwin",
 "Charles Darwin University|Casuarina campus",
 "Charles Darwin University|Danala - Education and Community Precinct",
 "Charles Sturt University|Albury-Wodonga",
 "Charles Sturt University|Bathurst",
 "Charles Sturt University|Canberra",
 "Charles Sturt University|Dubbo",
 "Charles Sturt University|Orange",
 "Charles Sturt University|Port Macquarie",
 "Charles Sturt University|Wagga Wagga",
 "Curtin University|Curtin Kalgoorlie",
 "Curtin University|Curtin Perth",
 "Curtin University|Perth City",
 "James Cook University|Cairns",
 "James Cook University|Townsville",
 "Murdoch University|Mandurah",
 "Murdoch University|Murdoch",
 "Southern Cross University|Coffs Harbour",
 "Southern Cross University|Gold Coast",
 "Southern Cross University|Gold Coast (Accounting)",
 "Southern Cross University|Gold Coast (Civil Engineering)",
 "Southern Cross University|Gold Coast (Early Childhood Specialisation)",
 "Southern Cross University|Gold Coast (Early Childhood/Primary Specialisation)",
 "Southern Cross University|Gold Coast (Mechanical Engineering)",
 "Southern Cross University|Gold Coast (Primary Specialisation)",
 "Southern Cross University|Gold Coast (Primary/Secondary Specialisation)",
 "Southern Cross University|Gold Coast (Secondary Specialisation)",
 "Southern Cross University|Lismore",
 "Southern Cross University|National Marine Science Centre Coffs Harbour",
 "Southern Cross University|Perth",
 "Southern Cross University|Perth (Accounting)",
 "Southern Cross University|Perth (Early Childhood Specialisation)",
 "Southern Cross University|Perth (Primary Specialisation)",
 "Southern Cross University|Perth (Secondary Specialisation)",
 "The University of Notre Dame Australia|Broome",
 "The University of Notre Dame Australia|Fremantle (Perth)",
 "The University of Western Australia|Perth",
 "University of Canberra|Bruce, Canberra",
 "University of Tasmania|Cradle Coast",
 "University of Tasmania|Hobart",
 "University of Tasmania|Launceston",
 "University of Wollongong|Bega Valley",
 "University of Wollongong|Eurobodalla",
 "University of Wollongong|Shoalhaven",
 "University of Wollongong|Wollongong",
 "Western Sydney University|Hawkesbury"
]);
const nonRegionalCampuses=new Set([
 "Federation University Australia|Melbourne City",
 "Victoria University|City (year 1); Footscray Nicholson (later years)",
 "Victoria University|City and Footscray Park",
 "Swinburne University of Technology|Melbourne",
 "Charles Darwin University|CDU Brisbane",
 "Charles Darwin University|CDU Sydney",
 "Charles Sturt University|Holmesglen",
 "Charles Sturt University|Melbourne",
 "Charles Sturt University|Sydney",
 "Charles Sturt University|United Theological College Sydney",
 "Deakin University|Melbourne Burwood",
 "Federation University Australia|Berwick",
 "James Cook University|Brisbane",
 "Queensland University of Technology|Gardens Point",
 "Queensland University of Technology|Kelvin Grove",
 "Southern Cross University|Brisbane",
 "Southern Cross University|Brisbane (Accounting)",
 "Southern Cross University|Brisbane (Early Childhood Specialisation)",
 "Southern Cross University|Melbourne",
 "Southern Cross University|Melbourne (Accounting)",
 "Southern Cross University|Melbourne (Early Childhood Specialisation)",
 "Southern Cross University|Sydney",
 "Southern Cross University|Sydney (Accounting)",
 "Southern Cross University|Sydney (Early Childhood Specialisation)",
 "Swinburne University of Technology|Hawthorn",
 "The University of Notre Dame Australia|Sydney",
 "The University of Queensland|Clinical Units, Teaching Hosps, St Lucia",
 "The University of Queensland|St Lucia",
 "University of Canberra|Mount Gravatt, QLD",
 "University of Canberra|South Bank, QLD",
 "University of Canberra|UC Sydney Hills, Castle Hill, NSW",
 "University of Tasmania|Melbourne Study Centre",
 "University of Tasmania|Sydney",
 "University of Tasmania|Ultimo Study Centre",
 "University of Wollongong|Liverpool",
 "University of Wollongong|Sutherland",
 "University of Wollongong|Sydney",
 "Victoria University|City",
 "Victoria University|Footscray Nicholson",
 "Victoria University|Footscray Park",
 "Victoria University|Footscray Park, St Albans#",
 "Victoria University|St Albans",
 "Western Sydney University|Bankstown City",
 "Western Sydney University|Campbelltown",
 "Western Sydney University|Liverpool",
 "Western Sydney University|Parramatta",
 "Western Sydney University|Parramatta City",
 "Western Sydney University|Penrith",
 "Western Sydney University|Sydney City"
]);
function locationType(r){const key=r[1]+'|'+String(r[3]||'').trim();return regionalCampuses.has(key)?'Regional':nonRegionalCampuses.has(key)?'Non-regional':'Not found';}
function terms(r){const s=String(r[4]||'').toLowerCase(),found=new Set();
 const months={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11};
 for(const [m,n] of Object.entries(months))if(new RegExp('\\b'+m+'[a-z]*\\b').test(s))found.add(n<=5?'Semester 1':n<=9?'Semester 2':'Summer Semester');
 if(/semester\s*1\b|\bs1\b|\bt1\b|trimester\s*1\b/i.test(s))found.add('Semester 1');
 if(/semester\s*2\b|\bs2\b|\bt2\b|trimester\s*2\b/i.test(s))found.add('Semester 2');
 if(/summer|semester\s*3\b|\bs3\b|\bt3\b|trimester\s*3\b/i.test(s))found.add('Summer Semester');
 if(/\bautumn\b/i.test(s))found.add('Semester 1');
 if(/\bspring\b/i.test(s))found.add('Semester 2');
 if(r[1]==='Southern Cross University'){if(/term\s*[12]\b/i.test(s))found.add('Semester 1');if(/term\s*[34]\b/i.test(s))found.add('Semester 2');if(/term\s*5\b/i.test(s))found.add('Summer Semester');}
 return [...found];}
const rowKey = row => [row[0], row[1], row[3], row[9], row[10]].join('|');
const degree = row => /^(bachelor|bachelor's)/i.test(row[0]) ? 'Bachelor' : 'Master';
const amounts = new Intl.NumberFormat('en-AU');
const fieldDefinitions = [
  {key:'university', label:'University', any:'All universities', value:r=>[r[1]]},
  {key:'state', label:'State or territory', any:'All states and territories', value:r=>[r[2]]},
  {key:'location', label:'Campus location', any:'All locations', value:r=>[locationType(r)], options:['Regional','Non-regional']},
  {key:'level', label:'Degree', any:'All degrees', value:r=>[degree(r)]},
  {key:'term', label:'Intake term', any:'All intake terms', value:terms, options:['Semester 1','Semester 2','Summer Semester']},
  {key:'category', label:'Subject area', any:'All subjects', value:categories}
];
const termLabels = {'Semester 1':'Semester 1 · Jan–May','Semester 2':'Semester 2 · Jun–Sep','Summer Semester':'Summer Semester · Oct–Nov'};
const indices = rows.map(row => {
  const values = fieldDefinitions.map(field=>field.value(row));
  const keywords = [row[0],row[1],row[2],row[3],row[4],row[9],speciality(row),...values[5]];
  if (/master of professional engineering/i.test(row[0])) keywords.push('MPE');
  return {row,values,search:keywords.join(' ').toLowerCase(),key:rowKey(row)};
});

function sourceLabel(url){
  if (/\.pdf(?:$|[?#])/i.test(url)) return 'University guide (PDF)';
  return 'University course page';
}
