from django.shortcuts import render,redirect, get_object_or_404
from django.contrib.auth.decorators import login_required
from .models import *
from django.http import JsonResponse
from django.contrib.auth import login, logout
from django.contrib import messages
from django.contrib.auth.forms import AuthenticationForm
from .forms import CustomUserCreationForm, LoginForm
import json


def about_view(request):
    return render(request, 'about.html')

@login_required
def quiz_list(request):
    quizzes = Quiz.objects.all()
    return render(request, "quiz_list.html", {"quizzes": quizzes})


@login_required
def quiz_detail(request, pk):
    quiz = get_object_or_404(Quiz, pk=pk)
    data = {
        "id": quiz.id,
        "title": quiz.title,
        "questions": [
            {
                "q": q.text,
                "choices": [c.text for c in q.choices.all()],
                "correct": [i for i, c in enumerate(q.choices.all()) if c.is_correct]
            } for q in quiz.questions.all()
        ]
    }
    return render(request, "quiz_detail.html", {"quiz": quiz, "quiz_data": data})



@login_required
def submit_quiz(request, pk):
    if request.method == "POST" and request.is_ajax():
        quiz = get_object_or_404(Quiz, pk=pk)
        data = request.POST
        total = quiz.questions.count()
        score = 0
        for q in quiz.questions.all():
            choice_id = int(data.get(f"q{q.id}", 0))
            if choice_id:
                choice = Choice.objects.get(pk=choice_id)
                if choice.is_correct:
                    score += 1
        Result.objects.create(user=request.user, quiz=quiz, score=score, total=total)
        return JsonResponse({"score": score, "total": total})
    return JsonResponse({"error": "Invalid request"})

@login_required
def dashboard(request):
    results = Result.objects.filter(user=request.user).order_by('-date')
    return render(request, "dashboard.html", {"results": results})




# ---------------- LOGIN ---------------- #

def login_view(request):
    if request.user.is_authenticated:
        return redirect('qcm_app:quiz_list')

    form = LoginForm(request, data=request.POST or None)

    if request.method == "POST":
        if form.is_valid():
            user = form.get_user()
            login(request, user)
            messages.success(request, "Connexion réussie 👌")
            return redirect('qcm_app:quiz_list')
        else:
            messages.error(request, "Nom d'utilisateur ou mot de passe incorrect")

    return render(request, "registration/login.html", {"form": form})

# ---------------- SIGNUP ---------------- #
def signup_view(request):
    if request.user.is_authenticated:
        return redirect('qcm_app:quiz_list')

    form = CustomUserCreationForm(request.POST or None)

    if request.method == "POST":
        if form.is_valid():
            user = form.save()
            login(request, user)
            messages.success(request, "Compte créé avec succès 🎉")
            return redirect('qcm_app:quiz_list')
        else:
            messages.error(request, "Veuillez corriger les erreurs du formulaire")

    return render(request, "registration/signup.html", {"form": form})
# ---------------- LOGOUT ---------------- #                                                                                                   

def logout_view(request):
    logout(request)
    messages.info(request, "Vous êtes déconnecté.")
    return redirect("qcm_app:login")
