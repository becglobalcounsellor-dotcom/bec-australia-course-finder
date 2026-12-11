const verifiedRequirements = [
  {
    "university": "Adelaide University",
    "course_name": "Master of Counselling and Psychotherapy",
    "requirement": "Casper Situational Judgement Test required; interview if invited.",
    "source_url": "https://adelaide.edu.au/study/degrees/master-of-counselling-and-psychotherapy/int/",
    "note": "University international page; 2027-specific page not independently verified."
  },
  {
    "university": "Adelaide University",
    "course_name": "Master of Counselling and Psychotherapy specialising in Clinical Practice",
    "requirement": "Casper Situational Judgement Test required; interview if invited.",
    "source_url": "https://adelaide.edu.au/study/degrees/master-of-counselling-and-psychotherapy-clinical-practice/int/",
    "note": "University international page; 2027-specific page not independently verified."
  },
  {
    "university": "Adelaide University",
    "course_name": "Master of Counselling and Psychotherapy specialising in Clinical Trauma Practice",
    "requirement": "Casper Situational Judgement Test required; interview if invited.",
    "source_url": "https://adelaide.edu.au/study/degrees/2027/master-of-counselling-and-psychotherapy-clinical-trauma-practice/int/",
    "note": "2027 international course page."
  },
  {
    "university": "Adelaide University",
    "course_name": "Master of Counselling and Psychotherapy specialising in Research",
    "requirement": "Casper Situational Judgement Test required; interview if invited.",
    "source_url": "https://adelaide.edu.au/study/degrees/2027/master-of-counselling-and-psychotherapy-research/int/",
    "note": "2027 international course page."
  }
];
const requirementByCourse = new Map(verifiedRequirements.map(item=>[item.university+'|'+item.course_name,item]));
const courseRequirement = row=>requirementByCourse.get(row[1]+'|'+row[0]);
