-- Cena da historia em que o conteudo gerado se passa. Vazio = conteudo sem cena
-- (tudo o que ja existia), entao a mudanca e so aditiva.
ALTER TABLE "listening_dialogues" ADD COLUMN "scene" TEXT NOT NULL DEFAULT '';
ALTER TABLE "sentence_patterns" ADD COLUMN "scene" TEXT NOT NULL DEFAULT '';
ALTER TABLE "can_do_lessons" ADD COLUMN "scene" TEXT NOT NULL DEFAULT '';
