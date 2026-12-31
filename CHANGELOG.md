# Changelog

The section of each version becomes the text of the GitHub release and of the Jellyfin catalog.

## 1.4.0

- New: "Leaving soon" announcements show the deletion date and the days actually left, instead of the number they started with. Existing announcements are updated too.
- New: titles that are saved or deleted leave the "Leaving soon" announcements by themselves. For saved titles, also select "Media Removed from Collection" in Maintainerr's notification agent.
- Fixed: clicking a webhook URL in the dashboard now copies it on http connections too.

## 1.3.1

- Fixed: Maintainerr announcements about several titles showed the name of the collection instead of the movies and shows.

## 1.3.0

- New: announcements also reach TV apps without the bell, such as Android TV, as a short on-screen notice. Never during playback; it can be turned off in the settings.
- New: with the jellyfin-helpdesk plugin installed, unread chat messages appear in the bell.
- The bell can be used with a TV remote.

## 1.2.1

- Fixed: with the File Transformation plugin installed, the login page and the movie/show pages stayed empty. Bacheca now changes only the main page of the web interface and no longer uses File Transformation.

## 1.2.0

First public release.

- Bell with announcements in the Jellyfin web interface, with read/unread state for each user
- Announcements for everyone, for administrators only or for selected users
- Automatic notifications from Seerr and Maintainerr, account expiry reminders from jfa-go, generic webhook
- Follows the language chosen in Jellyfin: English, Italian, Spanish, French, German and Portuguese
