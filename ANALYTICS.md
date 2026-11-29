# Gameplay events

The existing page-view counter stays on realtennis.goatcounter.com. Gameplay adds these event rows in the same dashboard:

| Event | Meaning |
| --- | --- |
| play-match | First successful human return in a match |
| play-practice | First successful human return in practice |
| play-tournament | First successful human return in a tournament match |
| play-tutorial | First successful human return in the controls lesson |
| play-engaged | At least one minute of active rally time and five successful human returns |
| play-match-complete | Reached the end of a match in which the human played |

Opening the page or clicking Start alone does not count as playing. Each milestone is sent at most once per play session; GoatCounter's normal visitor/session counting still applies. Paused, hidden, menu and change-of-ends time does not count as active rally time. Calibration is excluded.

Individual shots, clicks, mouse positions, player selections and scores are not sent. Local shot counts are used only to recognize the coarse engagement milestone. If GoatCounter is blocked, gameplay continues normally.
