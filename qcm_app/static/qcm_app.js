{% block scripts %}
<script>
// Données du quiz générées depuis Django
const quizzes = [
  {
    id: '{{ quiz.id }}',
    title: '{{ quiz.title|escapejs }}',
    questions: [
      {% for question in quiz.questions.all %}
      {
        q: "{{ question.text|escapejs }}",
        choices: [
          {% for choice in question.choices.all %}
            "{{ choice.text|escapejs }}"{% if not forloop.last %},{% endif %}
          {% endfor %}
        ],
        correct: [
          {% for choice in question.choices.all %}
            {% if choice.is_correct %}'{{ forloop.counter0 }}'{% if not forloop.last %},{% endif %}{% endif %}
          {% endfor %}
        ]
      }{% if not forloop.last %},{% endif %}
      {% endfor %}
    ]
  }
];

// Création du quiz
function createQuizBlock(qz){
  const card = document.createElement('div');
  card.className = 'card';
  const title = document.createElement('strong');
  title.textContent = qz.title + ' (' + qz.questions.length + ' questions)';
  card.appendChild(title);

  const form = document.createElement('form');
  form.dataset.quiz = qz.id;

  qz.questions.forEach((item, idx) => {
    const qnum = idx+1;
    const qdiv = document.createElement('div');
    qdiv.style.marginTop='8px';

    const qlabel = document.createElement('div');
    qlabel.innerHTML = '<strong>'+qnum+'.</strong> '+item.q;
    qdiv.appendChild(qlabel);

    item.choices.forEach((ch,j)=>{
      const id = `${qz.id}_q${qnum}_${j}`;
      const label = document.createElement('label');
      label.style.display='block';
      label.style.cursor='pointer';
      label.innerHTML = `<input type="radio" name="q${qnum}" value="${j}" id="${id}"> ${String.fromCharCode(97+j)}. ${ch}`;
      qdiv.appendChild(label);
    });

    form.appendChild(qdiv);
  });

  const controls = document.createElement('div');
  controls.className='controls';

  const checkBtn = document.createElement('button');
  checkBtn.type='button'; checkBtn.textContent='Vérifier';
  checkBtn.addEventListener('click',()=>checkQuiz(form,qz));

  const resetBtn = document.createElement('button');
  resetBtn.type='button'; resetBtn.className='alt'; resetBtn.textContent='Réinitialiser';
  resetBtn.addEventListener('click',()=>resetForm(form));

  const scoreDiv = document.createElement('div'); scoreDiv.className='score';

  controls.appendChild(checkBtn);
  controls.appendChild(resetBtn);
  controls.appendChild(scoreDiv);

  form.appendChild(controls);

  const result = document.createElement('div'); result.className='result';
  form.appendChild(result);

  card.appendChild(form);
  return card;
}

// Affichage du quiz
function render(){
  const container=document.getElementById('quizzes'); container.innerHTML='';
  quizzes.forEach(q=>container.appendChild(createQuizBlock(q)));
  loadHistory();
}

// Vérification et envoi AJAX
function checkQuiz(form,qz){
  const resDiv=form.querySelector('.result'); resDiv.style.display='none'; resDiv.innerHTML='';
  const scoreDiv=form.querySelector('.score');
  let hits=0, total=qz.questions.length;
  const answers={};

  qz.questions.forEach((q, idx)=>{
    const qnum = idx+1;
    const selected = form.querySelector(`[name="q${qnum}"]:checked`);
    answers[`q${qnum}`] = selected ? selected.value : '';

    if(!selected){
      const p=document.createElement('div'); p.className='wrong';
      p.textContent=`Question ${qnum}: non répondue (réponse: ${q.correct.map(c=>String.fromCharCode(97+parseInt(c))).join(',')})`;
      resDiv.appendChild(p);
    }
    else if(q.correct.includes(selected.value)){
      hits++;
      const p=document.createElement('div'); p.className='correct'; p.textContent=`Question ${qnum}: Correct`;
      resDiv.appendChild(p);
    }
    else{
      const p=document.createElement('div'); p.className='wrong';
      p.textContent=`Question ${qnum}: Incorrect — ta réponse: ${String.fromCharCode(97+parseInt(selected.value))} / bonne réponse: ${q.correct.map(c=>String.fromCharCode(97+parseInt(c))).join(',')}`;
      resDiv.appendChild(p);
    }
  });

  const percent=Math.round((hits/total)*100);
  scoreDiv.textContent=`Score : ${hits} / ${total} — ${percent}%`;
  resDiv.style.display='block';

  saveAttempt( qz.id, hits, total );
  saveAttemptToDB(qz.id, answers);
  loadHistory();
}

// Réinitialisation
function resetForm(form){
  form.querySelectorAll('input[type=radio]').forEach(i=>i.checked=false);
  form.querySelector('.score').textContent='';
  const res=form.querySelector('.result'); res.style.display='none'; res.innerHTML='';
}

// Historique local
function saveAttempt(quizId,hits,total){
  const key='qcm_attempts';
  const data=JSON.parse(localStorage.getItem(key)||'[]');
  data.push({quiz:quizId,hits,total,date:new Date().toISOString()});
  if(data.length>50) data.splice(0,data.length-50);
  localStorage.setItem(key,JSON.stringify(data));
}

function loadHistory(){
  const key='qcm_attempts';
  const data=JSON.parse(localStorage.getItem(key)||'[]');
  const hist=document.getElementById('history'); if(!hist) return;
  if(data.length===0){ hist.textContent='Aucune tentative enregistrée.'; return;}
  const last=data.slice(-5).reverse();
  hist.innerHTML='Dernières tentatives : '+last.map(d=>`${d.quiz} ${d.hits}/${d.total} (${new Date(d.date).toLocaleString()})`).join(' | ');
}

// Envoi AJAX vers Django pour enregistrer en DB
function saveAttemptToDB(quizId, answers){
  const csrfToken = '{{ csrf_token }}';
  const formData = new URLSearchParams();
  for(let key in answers){ formData.append(key, answers[key]); }

  fetch("{% url 'qcm_app:submit_quiz' quiz.id %}", {
    method:'POST',
    headers: { 'X-CSRFToken': csrfToken },
    body: formData
  }).then(resp=>resp.json()).then(data=>console.log("Score sauvegardé en DB", data));
}

// Reset global
document.getElementById('resetAll').addEventListener('click',()=>{
  if(confirm('Effacer toutes les données locales ?')){
    localStorage.removeItem('qcm_attempts');
    loadHistory();
    document.querySelectorAll('form').forEach(f=>resetForm(f));
  }
});

render();
</script>
{% endblock %}
