-- Allow the Slovenian interface preference without modifying the shipped migration.
alter table app_user drop constraint app_user_ui_language_check;
alter table app_user add constraint app_user_ui_language_check check (ui_language in ('de', 'en', 'sl'));
