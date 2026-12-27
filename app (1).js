const $=id=>document.getElementById(id);
let lang="en", category="all";
const current=document.body.dataset.tool||null;
try{lang=localStorage.getItem("lang")||"en"}catch(e){}
const L=(en,ar)=>lang==="ar"?ar:en;
const fail=(en,ar)=>{throw Error(L(en,ar))};
const fmt=(n,d=2)=>{if(!Number.isFinite(n))fail("The number is too large.","الرقم كبير جدا.");return String(Number(n.toFixed(d)))};
const toEn=s=>s.replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632).replace(/[۰-۹]/g,d=>d.charCodeAt(0)-1776).replace(/٫/g,".").replace(/،/g,",").trim();

/* ---------- inputs ---------- */
function text(id){
  const v=toEn($(id).value);
  if(!v)fail("Please fill in all fields.","املا كل الخانات.");
  return v;
}
function num(id,negative){
  const n=Number(text(id));
  if(!Number.isFinite(n)||(!negative&&n<0))fail("Enter a valid non-negative number.","اكتب رقم صحيح مش سالب.");
  return n;
}
const field=(id,en,ar,mode="decimal",hint="")=>`<label>${L(en,ar)}<input id="${id}" type="text" inputmode="${mode}" placeholder="${hint}"></label>`;
const select=(id,label,options,chosen)=>`<label>${label}<select id="${id}">${options.map(([v,t])=>`<option value="${v}" ${v===chosen?"selected":""}>${t}</option>`).join("")}</select></label>`;

/* ---------- dates (UTC noon avoids daylight-saving errors) ---------- */
const G_EN=["January","February","March","April","May","June","July","August","September","October","November","December"];
const G_AR=["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
const H_EN=["Muharram","Safar","Rabi I","Rabi II","Jumada I","Jumada II","Rajab","Shaban","Ramadan","Shawwal","Dhu al-Qadah","Dhu al-Hijjah"];
const H_AR=["محرم","صفر","ربيع الأول","ربيع الآخر","جمادى الأولى","جمادى الآخرة","رجب","شعبان","رمضان","شوال","ذو القعدة","ذو الحجة"];
const monthNames=h=>h?L(H_EN,H_AR):L(G_EN,G_AR);
function dateField(id,label,hijri){
  const opts=(first,list)=>`<option value="">${first}</option>`+list.map((t,i)=>`<option value="${i+1}">${t}</option>`).join("");
  return `<p class="title">${label}</p><div class="date-row">
  <select id="${id}D">${opts(L("Day","يوم"),Array.from({length:hijri?30:31},(_,i)=>i+1))}</select>
  <select id="${id}M">${opts(L("Month","شهر"),monthNames(hijri))}</select>
  <input id="${id}Y" type="text" inputmode="numeric" maxlength="4" placeholder="${L("Year","السنة")}"></div>`;
}
const makeDate=(y,m,d)=>new Date(Date.UTC(y,m-1,d,12));
const today=()=>{const n=new Date();return makeDate(n.getFullYear(),n.getMonth()+1,n.getDate())};
const parts=(id)=>[`${id}Y`,`${id}M`,`${id}D`].map(x=>Number(text(x)));
function readDate(id){
  const [y,m,d]=parts(id), date=makeDate(y,m,d);
  if(!(y>=1900&&y<=2200)||date.getUTCFullYear()!==y||date.getUTCMonth()!==m-1||date.getUTCDate()!==d)
    fail("Please enter a valid date (year 1900 or later).","اكتب تاريخ صحيح (من سنة 1900).");
  return date;
}
function addMonths(date,n){
  const y=date.getUTCFullYear(), m=date.getUTCMonth()+n;
  const last=new Date(Date.UTC(y,m+1,0)).getUTCDate();
  return new Date(Date.UTC(y,m,Math.min(date.getUTCDate(),last),12));
}
function span(a,b){
  let months=(b.getUTCFullYear()-a.getUTCFullYear())*12+b.getUTCMonth()-a.getUTCMonth();
  if(addMonths(a,months)>b)months--;
  const days=Math.round((b-addMonths(a,months))/864e5);
  return L(`${Math.floor(months/12)} years, ${months%12} months, ${days} days`,`${Math.floor(months/12)} سنة و ${months%12} شهر و ${days} يوم`);
}
const hijriFormat=new Intl.DateTimeFormat("en-US-u-ca-islamic-umalqura-nu-latn",{timeZone:"UTC",day:"numeric",month:"numeric",year:"numeric"});
function toHijri(date){
  const p={};hijriFormat.formatToParts(date).forEach(x=>p[x.type]=parseInt(x.value,10));
  return [p.year,p.month,p.day];
}
function fromHijri(y,m,d){
  const guess=Date.UTC(622,6,19,12)+Math.round((y-1)*354.367+(m-1)*29.53+d-1)*864e5;
  for(let i=-10;i<=10;i++){
    const date=new Date(guess+i*864e5), h=toHijri(date);
    if(h[0]===y&&h[1]===m&&h[2]===d)return date;
  }
  return null;
}
const showDate=(d,m,y,h)=>`${d} ${monthNames(h)[m-1]} ${y}`;

/* ---------- unit converters ---------- */
function converter(units,from,to){
  const opts=()=>Object.entries(units).map(([k,u])=>[k,L(u[1],u[2])]);
  return {
    form:()=>field("value","Value","القيمة")+`<div class="row">${select("from",L("From","من"),opts(),from)}${select("to",L("To","إلى"),opts(),to)}</div>`,
    run:()=>{
      const v=num("value"), a=units[text("from")], b=units[text("to")];
      return [`${v} ${L(a[1],a[2])} = ${fmt(v*a[0]/b[0],6)} ${L(b[1],b[2])}`];
    }
  };
}

const GRADES=[["4","A+ / A"],["3.7","A-"],["3.3","B+"],["3","B"],["2.7","B-"],["2.3","C+"],["2","C"],["1.7","C-"],["1.3","D+"],["1","D"],["0","F"]];
let courses=0;
function courseRow(){
  courses++;
  return `<div class="row course">${select("g"+courses,L("Grade","التقدير"),GRADES,"4")}${field("h"+courses,"Credit hours","عدد الساعات")}</div>`;
}

/* ---------- calculators ---------- */
function evaluate(text){
  const t=text.match(/\d+\.?\d*|\.\d+|[-+×÷%]/g)||[];let i=0;
  const bad=()=>fail("Check the expression.","راجع العملية.");
  const factor=()=>{
    if(t[i]==="-"){i++;return -factor()}
    let n=Number(t[i++]);if(!Number.isFinite(n))bad();
    while(t[i]==="%"){i++;n/=100}
    return n;
  };
  const term=()=>{let n=factor();while(t[i]==="×"||t[i]==="÷"){
    const op=t[i++],m=factor();if(op==="÷"&&!m)fail("You cannot divide by zero.","ماينفعش تقسم على صفر.");
    n=op==="×"?n*m:n/m}return n};
  let n=term();while(t[i]==="+"||t[i]==="-"){const op=t[i++],m=term();n=op==="+"?n+m:n-m}
  if(i<t.length||!Number.isFinite(n))bad();
  return String(Number(n.toPrecision(12)));
}
function press(k){
  const d=$("display");clearOutput();
  if(k==="C")d.value="";
  else if(k==="⌫")d.value=d.value.slice(0,-1);
  else if(k==="="){
    try{d.value=evaluate(d.value)}
    catch(e){$("error").textContent=e.message;$("error").style.display="block"}
  }else d.value+=k;
}

let degrees=true;
function science(text){
  const t=text.match(/asin|acos|atan|sin|cos|tan|log|ln|\d+\.?\d*|\.\d+|[-+×÷^()!%π√e]/g)||[];let i=0;
  const bad=()=>fail("Check the expression.","راجع العملية.");
  if(t.join("")!==text)bad();
  const rad=x=>degrees?x*Math.PI/180:x, deg=x=>degrees?x*180/Math.PI:x;
  const clean=x=>Math.abs(x)<1e-12?0:x;
  const F={sin:x=>clean(Math.sin(rad(x))),cos:x=>clean(Math.cos(rad(x))),
    tan:x=>Math.abs(Math.cos(rad(x)))<1e-12?NaN:clean(Math.tan(rad(x))),
    asin:x=>deg(Math.asin(x)),acos:x=>deg(Math.acos(x)),atan:x=>deg(Math.atan(x)),log:Math.log10,ln:Math.log,"√":Math.sqrt};
  const atom=()=>{
    const k=t[i++];
    if(k==="("){const n=sum();if(t[i]===")")i++;else if(i<t.length)bad();return n}
    if(Object.hasOwn(F,k))return F[k](power());
    if(k==="π")return Math.PI;
    if(k==="e")return Math.E;
    if(!/^[\d.]/.test(k||""))bad();
    return Number(k);
  };
  const postfix=()=>{let n=atom();while(t[i]==="!"||t[i]==="%"){
    if(t[i++]==="%")n/=100;
    else{if(!Number.isInteger(n)||n<0||n>170)bad();let r=1;for(let j=2;j<=n;j++)r*=j;n=r}}return n};
  const power=()=>{
    if(t[i]==="-"){i++;return -power()}
    const n=postfix();if(t[i]!=="^")return n;i++;return Math.pow(n,power())};
  const term=()=>{let n=power();while(i<t.length&&!["+","-",")"].includes(t[i])){
    const op=t[i]==="×"||t[i]==="÷"?t[i++]:"×";
    if(/^[\d.]/.test(t[i]||"")&&/^[\d.]/.test(t[i-1]||""))bad();
    const m=power();if(op==="÷"&&!m)fail("You cannot divide by zero.","ماينفعش تقسم على صفر.");
    n=op==="×"?n*m:n/m}return n};
  const sum=()=>{let n=term();while(t[i]==="+"||t[i]==="-"){const op=t[i++],m=term();n=op==="+"?n+m:n-m}return n};
  const n=sum();
  if(i<t.length)bad();
  if(!Number.isFinite(n))fail("Math error.","خطأ رياضي.");
  /* plain digits, so the result can be used in the next step */
  const out=Number(n.toPrecision(12));
  return Math.abs(out)>=1e21||(out&&Math.abs(out)<1e-6)?out.toExponential().replace(/e\+?(-?)(\d+)/,"×10^$1$2"):String(out);
}
const SCI=["sin","cos","tan","^","asin","acos","atan","√","log","ln","π","e","(",")","!","%","C","⌫","mode","÷","7","8","9","×","4","5","6","-","1","2","3","+","0",".","="];
function pressSci(k,button){
  const d=$("display");clearOutput();
  if(k==="mode"){degrees=!degrees;button.textContent=degrees?"DEG":"RAD"}
  else if(k==="C")d.value="";
  else if(k==="⌫")d.value=d.value.replace(/(asin\(|acos\(|atan\(|sin\(|cos\(|tan\(|log\(|ln\(|√\(|.)$/,"");
  else if(k==="="){
    try{d.value=science(d.value)}
    catch(e){$("error").textContent=e.message;$("error").style.display="block"}
  }else d.value+=/^(a?sin|a?cos|a?tan|log|ln|√)$/.test(k)?k+"(":k;
  d.scrollLeft=d.scrollWidth;
}

const tools={
  basic:{cat:"math",icon:"🧮",name:["Calculator","الآلة الحاسبة"],desc:["Add, subtract, multiply, divide.","جمع وطرح وضرب وقسمة."],
    form:()=>`<input id="display" readonly dir="ltr" aria-label="${L("Display","الشاشة")}" placeholder="0"><div class="keys" dir="ltr">${["C","⌫","%","÷","7","8","9","×","4","5","6","-","1","2","3","+","0",".","="].map(k=>`<button type="button" data-k="${k}">${k}</button>`).join("")}</div>`,
    run:()=>[evaluate($("display").value)]},
  scientific:{cat:"math",icon:"🔬",name:["Scientific Calculator","الآلة الحاسبة العلمية"],desc:["Trigonometry, logs, powers.","دوال مثلثية ولوغاريتمات وأسس."],
    form:()=>`<input id="display" readonly dir="ltr" aria-label="${L("Display","الشاشة")}" placeholder="0"><div class="keys sci" dir="ltr">${SCI.map(k=>`<button type="button" data-k="${k}">${k==="mode"?(degrees?"DEG":"RAD"):k}</button>`).join("")}</div>`,
    run:()=>[science($("display").value)]},
  percentage:{cat:"math",icon:"📊",name:["Percentage Calculator","حاسبة النسبة المئوية"],desc:["Calculate percentages easily.","احسب النسبة بسهولة."],
    form:()=>field("p","Percentage (%)","النسبة (%)")+field("n","Number","الرقم"),
    run:()=>{const p=num("p"),n=num("n");return [L(`${p}% of ${n} = ${fmt(p*n/100)}`,`${p}% من ${n} = ${fmt(p*n/100)}`)]}},
  discount:{cat:"finance",icon:"🏷️",name:["Discount Calculator","حاسبة الخصم"],desc:["Calculate discounts and savings.","احسب الخصم والتوفير."],
    form:()=>field("price","Original price","السعر الأصلي")+field("off","Discount (%)","الخصم (%)"),
    run:()=>{const p=num("price"),o=num("off");if(o>100)fail("Discount cannot exceed 100%.","الخصم ماينفعش يزيد عن 100%.");
      return [L("Final price: ","السعر بعد الخصم: ")+fmt(p-p*o/100),L("You save: ","وفرت: ")+fmt(p*o/100)]}},
  tip:{cat:"finance",icon:"💵",name:["Tip Calculator","حاسبة البقشيش"],desc:["Split bills and calculate tips.","قسّم الحساب واحسب البقشيش."],
    form:()=>field("bill","Bill amount","قيمة الفاتورة")+field("tip","Tip (%)","البقشيش (%)")+field("people","Number of people","عدد الأشخاص","numeric"),
    run:()=>{const total=num("bill")*(1+num("tip")/100),n=num("people");
      if(!Number.isInteger(n)||n<1)fail("People must be a whole number, at least 1.","عدد الأشخاص لازم رقم صحيح من 1.");
      return [L("Total: ","الإجمالي: ")+fmt(total),L("Each pays: ","كل واحد يدفع: ")+fmt(total/n)]}},
  loan:{cat:"finance",icon:"🏦",name:["Loan Calculator","حاسبة القسط"],desc:["Monthly loan payment.","احسب القسط الشهري للقرض."],
    form:()=>field("amount","Loan amount","مبلغ القرض")+field("rate","Yearly interest (%)","الفايدة السنوية (%)")+field("months","Months","عدد الشهور","numeric")+
      select("type",L("Interest type","نوع الفايدة"),[["reducing",L("Reducing balance","متناقصة")],["flat",L("Flat","ثابتة")]],"reducing"),
    run:()=>{const a=num("amount"),r=num("rate")/1200,n=num("months");
      if(!Number.isInteger(n)||n<1||n>600)fail("Months must be a whole number from 1 to 600.","الشهور لازم من 1 لـ 600.");
      const pay=text("type")==="flat"?a*(1+r*n)/n:(r?a*r/(1-Math.pow(1+r,-n)):a/n);
      return [L("Monthly payment: ","القسط الشهري: ")+fmt(pay),L("Total paid: ","إجمالي المدفوع: ")+fmt(pay*n),L("Total interest: ","إجمالي الفايدة: ")+fmt(pay*n-a)]},
    note:["Estimate only. Bank fees are not included.","الرقم تقريبي، ومش شامل المصاريف الإدارية."]},
  zakat:{cat:"finance",icon:"🕌",name:["Zakat Calculator","حاسبة الزكاة"],desc:["Zakat on savings and gold value.","زكاة المال المدخر."],
    form:()=>field("gold","Price of 1 gram of 21k gold today","سعر جرام الذهب عيار 21 النهارده")+field("money","Savings held for a lunar year","المال اللي مر عليه سنة هجرية")+field("debt","Debts to deduct (write 0 if none)","الديون اللي عليك (اكتب 0 لو مفيش)"),
    run:()=>{const g=num("gold"),m=num("money"),d=num("debt");if(!g)fail("Enter the gold price.","اكتب سعر الذهب.");
      const nisab=85*g,net=Math.max(0,m-d),first=L("Nisab (85 g of 21k): ","النصاب (85 جرام عيار 21): ")+fmt(nisab);
      return net>=nisab?[L("Zakat due: ","الزكاة الواجبة: ")+fmt(net*.025),first]:[L("No zakat: below the nisab","مفيش زكاة: المبلغ أقل من النصاب"),first]},
    note:["An estimate for money only. Ask a scholar about your case.","تقدير لزكاة المال بس. لو حالتك فيها تفاصيل اسأل دار الإفتاء."]},
  average:{cat:"math",icon:"📈",name:["Average Calculator","حاسبة المتوسط"],desc:["Find the average of numbers.","متوسط مجموعة أرقام."],
    form:()=>field("list","Numbers separated by commas","الأرقام وبينها فاصلة","text","10, 20, 30"),
    run:()=>{const items=text("list").split(",").map(x=>x.trim()), n=items.map(Number);
      if(items.some(x=>!x)||n.some(x=>!Number.isFinite(x)))fail("Enter valid numbers separated by commas.","اكتب أرقام صحيحة بينها فاصلة.");
      return [L("Average: ","المتوسط: ")+fmt(n.reduce((a,b)=>a+b,0)/n.length)]}},
  gpa:{cat:"math",icon:"🎓",name:["GPA Calculator","حاسبة المعدل GPA"],desc:["Your GPA out of 4.","معدلك من 4."],
    form:()=>{courses=0;return `<div id="courses">${courseRow()+courseRow()+courseRow()}</div><button type="button" class="ghost" id="add">${L("+ Add course","+ ضيف مادة")}</button>`},
    run:()=>{let points=0,hours=0;
      for(let i=1;i<=courses;i++){
        if(!$("h"+i).value.trim())continue;
        const h=num("h"+i);points+=h*Number($("g"+i).value);hours+=h;
      }
      if(!hours)fail("Enter the hours for at least one course.","اكتب ساعات مادة واحدة على الأقل.");
      return ["GPA: "+fmt(points/hours),L("Total hours: ","مجموع الساعات: ")+fmt(hours)]},
    note:["Grade points differ between universities.","نقاط التقديرات بتختلف من جامعة للتانية."]},
  bmi:{cat:"utility",icon:"⚖️",name:["BMI Calculator","حاسبة كتلة الجسم BMI"],desc:["Weight for your height.","الوزن المناسب للطول."],
    form:()=>field("w","Weight (kg)","الوزن (كجم)")+field("h","Height (cm)","الطول (سم)"),
    run:()=>{const w=num("w"),h=num("h")/100;
      if(w<20||w>400||h<1||h>2.5)fail("Enter a realistic weight and height.","اكتب وزن وطول منطقيين.");
      const b=Number((w/(h*h)).toFixed(1));
      const c=b<18.5?L("Underweight","أقل من الطبيعي"):b<25?L("Healthy","طبيعي"):b<30?L("Overweight","وزن زايد"):L("Obesity","سمنة");
      return [`BMI: ${b} (${c})`,L("Healthy weight: ","الوزن الطبيعي: ")+`${fmt(18.5*h*h,1)} - ${fmt(24.9*h*h,1)} ${L("kg","كجم")}`]},
    note:["For adults only. It is a guide, not a diagnosis.","للبالغين بس، ومؤشر تقريبي مش تشخيص طبي."]},
  age:{cat:"utility",icon:"🎂",name:["Age Calculator","حاسبة العمر"],desc:["Calculate your exact age.","احسب عمرك بالظبط."],
    form:()=>dateField("birth",L("Date of birth","تاريخ الميلاد")),
    run:()=>{const b=readDate("birth");if(b>today())fail("The date is in the future.","التاريخ ده لسه ماجاش.");return [span(b,today())]}},
  datediff:{cat:"utility",icon:"📅",name:["Date Difference","الفرق بين تاريخين"],desc:["Time between two dates.","المدة بين تاريخين."],
    form:()=>dateField("a",L("First date","التاريخ الأول"))+dateField("b",L("Second date","التاريخ التاني")),
    run:()=>{let a=readDate("a"),b=readDate("b");if(a>b)[a,b]=[b,a];return [span(a,b),L("Total days: ","إجمالي الأيام: ")+Math.round((b-a)/864e5)]}},
  hijri:{cat:"utility",icon:"🌙",name:["Hijri Converter","محوّل هجري وميلادي"],desc:["Convert between both calendars.","حوّل بين التاريخين."],
    form:()=>select("dir",L("Direction","التحويل"),[["gh",L("Gregorian to Hijri","ميلادي إلى هجري")],["hg",L("Hijri to Gregorian","هجري إلى ميلادي")]],tools.hijri.mode)+
      dateField("d",L("Date","التاريخ"),tools.hijri.mode==="hg"),
    mode:"gh",
    run:()=>{
      if(tools.hijri.mode==="gh"){
        const date=readDate("d"),y=date.getUTCFullYear();
        if(y<1938||y>2076)fail("Supported years: 1938 to 2076.","السنين المتاحة من 1938 لـ 2076.");
        const [hy,hm,hd]=toHijri(date);return [showDate(hd,hm,hy,true)];
      }
      const [y,m,d]=parts("d");
      if(y<1357||y>1500)fail("Supported years: 1357 to 1500.","السنين المتاحة من 1357 لـ 1500.");
      const date=fromHijri(y,m,d);
      if(!date)fail("This Hijri date does not exist.","التاريخ الهجري ده مش موجود.");
      return [showDate(date.getUTCDate(),date.getUTCMonth()+1,date.getUTCFullYear())]},
    note:["Umm al-Qura calendar. Moon sighting may differ by a day.","حسب تقويم أم القرى، وممكن يختلف يوم عن رؤية الهلال."]},
  length:{cat:"utility",icon:"📏",name:["Length Converter","محوّل الأطوال"],desc:["Convert between length units.","حوّل بين وحدات الطول."],
    ...converter({mm:[.001,"mm","ملليمتر"],cm:[.01,"cm","سنتيمتر"],m:[1,"m","متر"],km:[1000,"km","كيلومتر"],inch:[.0254,"inch","بوصة"],foot:[.3048,"foot","قدم"],yard:[.9144,"yard","ياردة"],mile:[1609.344,"mile","ميل"]},"m","cm")},
  weight:{cat:"utility",icon:"🏋️",name:["Weight Converter","محوّل الوزن"],desc:["Kilograms, pounds and more.","كيلو ورطل وغيرهم."],
    ...converter({mg:[1e-6,"mg","ملليجرام"],g:[.001,"g","جرام"],kg:[1,"kg","كيلوجرام"],ton:[1000,"ton","طن"],lb:[.45359237,"lb","رطل إنجليزي"],oz:[.028349523125,"oz","أونصة"]},"kg","g")},
  area:{cat:"utility",icon:"📐",name:["Area Converter","محوّل المساحة"],desc:["Meters, feddan and more.","متر وفدان وقيراط."],
    ...converter({m2:[1,"m²","متر مربع"],km2:[1e6,"km²","كيلومتر مربع"],ft2:[.09290304,"ft²","قدم مربع"],qirat:[4200.83/24,"qirat","قيراط"],feddan:[4200.83,"feddan","فدان"],hectare:[1e4,"hectare","هكتار"]},"feddan","m2")},
  temp:{cat:"utility",icon:"🌡️",name:["Temperature Converter","محوّل الحرارة"],desc:["Celsius, Fahrenheit, Kelvin.","مئوي وفهرنهايت وكلفن."],
    form:()=>{const o=[["C",L("Celsius","مئوي")],["F",L("Fahrenheit","فهرنهايت")],["K",L("Kelvin","كلفن")]];
      return field("value","Value","القيمة","text")+`<div class="row">${select("from",L("From","من"),o,"C")}${select("to",L("To","إلى"),o,"F")}</div>`},
    run:()=>{const v=num("value",true),a=text("from"),b=text("to");
      const k=a==="C"?v+273.15:a==="F"?(v-32)*5/9+273.15:v;
      if(k<0)fail("Below absolute zero.","أقل من الصفر المطلق.");
      const out=b==="C"?k-273.15:b==="F"?(k-273.15)*9/5+32:k;
      return [`${v} ${a} = ${fmt(out)} ${b}`]}}
};

/* ---------- page ---------- */
const PAGES={about:["About","من نحن"],privacy:["Privacy Policy","الخصوصية"],contact:["Contact","تواصل"]};
const CATS={all:["All","الكل"],math:["Math","رياضيات"],finance:["Finance","فلوس"],utility:["Utility","أدوات"]};
function filterCards(){
  const q=$("search").value.toLowerCase().trim();let count=0;
  document.querySelectorAll(".card").forEach(c=>{
    const t=tools[c.dataset.key];
    const show=(category==="all"||t.cat===category)&&[...t.name,...t.desc].join(" ").toLowerCase().includes(q);
    c.style.display=show?"block":"none";if(show)count++;
  });
  $("empty").style.display=count?"none":"block";
}
function render(){
  document.documentElement.lang=lang;document.documentElement.dir=L("ltr","rtl");
  $("lang").textContent=L("العربية","English");
  $("tagline").textContent=L("Simple and free online calculators","حاسبات أونلاين بسيطة ومجانية");
  $("rights").textContent=L("All rights reserved.","جميع الحقوق محفوظة.");
  $("pages").innerHTML=Object.entries(PAGES).map(([k,n])=>`<a href="${k}.html">${L(...n)}</a>`).join("");
  if(current){
    clearOutput();drawForm();
    $("title").textContent=L(...tools[current].name);
  }
  if($("grid")){
    $("search").placeholder=L("Search for a calculator...","دوّر على حاسبة...");
    $("empty").textContent=L("No calculators found.","مفيش حاسبة بالاسم ده.");
    $("filters").innerHTML=Object.entries(CATS).map(([k,n])=>`<button class="filter ${k===category?"active":""}" data-category="${k}">${L(...n)}</button>`).join("");
    $("grid").innerHTML=Object.entries(tools).map(([k,t])=>`<a class="card" data-cat="${t.cat}" data-key="${k}" href="${k}.html"><div class="emoji">${t.icon}</div><h3>${L(...t.name)}</h3><p>${L(...t.desc)}</p></a>`).join("");
    filterCards();
  }
}
function clearOutput(){$("result").style.display="none";$("error").style.display="none"}
function drawForm(){
  const t=tools[current];
  $("calc").style.display=current==="basic"||current==="scientific"?"none":"";
  $("calc").textContent=L("Calculate","احسب");
  $("fields").innerHTML=t.form()+(t.note?`<p class="note" style="margin:0 0 12px">${L(...t.note)}</p>`:"");
}
function copy(value,button){
  const done=()=>button.textContent=L("Copied ✓","اتنسخ ✓");
  const old=()=>{const a=document.createElement("textarea");a.value=value;document.body.appendChild(a);a.select();
    if(document.execCommand("copy"))done();a.remove()};
  navigator.clipboard?navigator.clipboard.writeText(value).then(done,old):old();
}
function showResult(lines){
  const box=$("result");box.innerHTML=`<small>${L("Your result","النتيجة")}</small>`;
  lines.forEach(line=>{const s=document.createElement("strong");s.dir="auto";s.textContent=line;box.appendChild(s)});
  const actions=document.createElement("div");actions.className="actions";
  [[L("Copy result","انسخ النتيجة"),b=>copy(lines.join("\n"),b)],[L("Copy link","انسخ اللينك"),b=>copy(location.href,b)]].forEach(([label,action])=>{
    const b=document.createElement("button");b.type="button";b.className="ghost";b.textContent=label;b.onclick=()=>action(b);actions.appendChild(b);
  });
  box.appendChild(actions);box.style.display="block";
}
$("lang").addEventListener("click",()=>{lang=L("ar","en");try{localStorage.setItem("lang",lang)}catch(e){}render()});
if(current){
  $("form").addEventListener("submit",e=>{
    e.preventDefault();clearOutput();
    try{showResult(tools[current].run())}
    catch(err){$("error").textContent=err.message;$("error").style.display="block"}
  });
  $("fields").addEventListener("click",e=>{const k=e.target.dataset.k;if(k)current==="scientific"?pressSci(k,e.target):press(k);if(e.target.id==="add")$("courses").insertAdjacentHTML("beforeend",courseRow())});
  $("fields").addEventListener("change",e=>{if(e.target.id==="dir"){tools.hijri.mode=e.target.value;clearOutput();drawForm()}});
  $("fields").addEventListener("input",clearOutput);
}
if($("grid")){
  /* old links such as index.html#zakat */
  const old=location.hash.slice(1);if(Object.hasOwn(tools,old)||Object.hasOwn(PAGES,old))location.replace(old+".html");
  $("filters").addEventListener("click",e=>{const b=e.target.closest(".filter");if(!b)return;category=b.dataset.category;render()});
  $("search").addEventListener("input",filterCards);
}
/* type into the two calculators from a computer keyboard */
document.addEventListener("keydown",e=>{
  if((current!=="basic"&&current!=="scientific")||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==="Enter"&&e.target.closest("a,#lang"))return;
  const map={"*":"×","/":"÷",Enter:"=","=":"=",Backspace:"⌫",Delete:"C"};
  const k=map[e.key]||e.key;
  const allowed=current==="basic"?/^[0-9.+\-×÷%=⌫C]$/:/^[0-9.+\-×÷%=⌫C()^!e]$/;
  if(!allowed.test(k))return;
  e.preventDefault();
  current==="basic"?press(k):pressSci(k);
});
$("year").textContent=new Date().getFullYear();
render();

/* ---------- visitor statistics: Google Analytics loads only after consent ---------- */
const GA_ID="G-GT3WG77Y8R";
function getConsent(){try{return localStorage.getItem("consent")}catch(e){return null}}
function loadAnalytics(){
  window["ga-disable-"+GA_ID]=false;
  if(window.gtag)return;
  window.dataLayer=window.dataLayer||[];
  window.gtag=function(){dataLayer.push(arguments)};
  gtag("js",new Date());gtag("config",GA_ID);
  const s=document.createElement("script");s.async=true;s.src="https://www.googletagmanager.com/gtag/js?id="+GA_ID;document.head.appendChild(s);
}
function setConsent(value){
  try{localStorage.setItem("consent",value)}catch(e){}
  if(value==="yes")loadAnalytics();
  else{
    window["ga-disable-"+GA_ID]=true;
    document.cookie.split(";").map(c=>c.split("=")[0].trim()).filter(n=>n.startsWith("_ga")).forEach(n=>{
      ["",";domain="+location.hostname,";domain=."+location.hostname].forEach(d=>document.cookie=n+"=;max-age=0;path=/"+d)});
  }
  banner(false);
}
function banner(show){
  let b=$("consent");
  if(!show){if(b)b.remove();return}
  if(!b){b=document.createElement("div");b.id="consent";document.body.appendChild(b)}
  b.style.cssText="position:fixed;left:12px;right:12px;bottom:12px;max-width:520px;margin:auto;z-index:20;background:#0f2218;border:1px solid #4ade80;border-radius:14px;padding:14px;font-size:14px;text-align:center";
  b.innerHTML=`<p style="margin:0 0 10px">${L("We use Google Analytics cookies to count visits, only if you agree.","بنستخدم كوكيز Google Analytics لعدّ الزيارات، بس لو وافقت.")} <a href="privacy.html" style="color:#4ade80">${L("Privacy","الخصوصية")}</a></p><div style="display:flex;gap:8px"><button class="calculate" data-v="yes">${L("Accept","موافق")}</button><button class="calculate" data-v="no">${L("Reject","رفض")}</button></div>`;
  b.onclick=e=>{const v=e.target.dataset.v;if(v)setConsent(v)};
}
const choice=document.createElement("button");
choice.type="button";choice.className="ghost";
choice.onclick=()=>banner(true);
document.querySelector("footer").appendChild(choice);
function labels(){
  choice.textContent=L("Cookie settings","إعدادات الكوكيز");
  if($("consent"))banner(true);
}
$("lang").addEventListener("click",labels);
labels();
if(getConsent()==="yes")loadAnalytics();
else if(getConsent()!=="no")banner(true);
