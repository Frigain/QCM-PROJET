
from django.contrib import admin
from .models import Quiz, Question, Choice, Result

# --- Inline pour afficher les choix directement dans les questions ---
class ChoiceInline(admin.TabularInline):
    model = Choice
    extra = 3  # Nombre de champs "Choix" affichés par défaut
    fields = ('text', 'is_correct')
    show_change_link = True


# --- Inline pour afficher les questions dans un quiz ---
class QuestionInline(admin.TabularInline):
    model = Question
    extra = 2
    show_change_link = True


# --- Admin pour les questions ---
@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = ('text', 'quiz')
    list_filter = ('quiz',)
    search_fields = ('text',)
    inlines = [ChoiceInline]


# --- Admin pour les quiz ---
@admin.register(Quiz)
class QuizAdmin(admin.ModelAdmin):
    list_display = ('title', 'question_count', 'created_at_display')
    search_fields = ('title',)
    inlines = [QuestionInline]

    def question_count(self, obj):
        return obj.questions.count()
    question_count.short_description = "Nombre de questions"

    def created_at_display(self, obj):
        if hasattr(obj, 'created_at'):
            return obj.created_at.strftime("%d/%m/%Y")
        return "-"
    created_at_display.short_description = "Date de création"


# --- Admin pour les résultats ---
@admin.register(Result)
class ResultAdmin(admin.ModelAdmin):
    list_display = ('user', 'quiz', 'score', 'total', 'date')
    list_filter = ('quiz', 'date')
    search_fields = ('user__username', 'quiz__title')


# --- Admin pour les choix (optionnel si déjà inline) ---
@admin.register(Choice)
class ChoiceAdmin(admin.ModelAdmin):
    list_display = ('text', 'question', 'is_correct')
    list_filter = ('is_correct', 'question__quiz')
    search_fields = ('text',)
