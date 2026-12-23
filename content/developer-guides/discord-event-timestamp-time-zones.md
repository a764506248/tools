A Discord announcement that says “Friday at 7” gives readers two jobs. They need to work out which time zone the organizer meant and which day that becomes where they live. A Discord timestamp carries one instant instead. Discord displays that instant in each reader’s time zone and language.

## Enter the organizer's date and time zone

Suppose a game starts on January 15, 2027 at 19:00 in New York. In the free [Discord Timestamp Generator](/tools/discord-timestamp/), choose that date and time and set the event zone to `America/New_York`. The generated UTC instant should be January 16 at 00:00 UTC. The zone used to calculate the event is the one where the event was planned, regardless of the device used to write the announcement.

That example is built into the tool. Click **Use example** and compare the UTC line with the expected instant. The displayed source offset is `-05:00` for that New York date. A July event in the same zone ordinarily has another offset because that zone follows seasonal clock rules. Choosing a named zone allows the conversion to account for the date.

## Paste the date and countdown into the announcement

Copy `<t:1800057600:F>` for a full date and time. Add `<t:1800057600:R>` if readers should also see a countdown. Paste the codes into a Discord message as plain text, outside backticks. Send a test in a channel you can use for rehearsal before scheduling the announcement.

Both codes carry the same Unix seconds value. The capital `F` requests a full date and time, and `R` requests relative time. For a recurring event, generate a new code for each date so holidays, summer time or schedule changes can be reflected in the post. The relative label eventually changes from time remaining to time elapsed.

## Resolve times around clock changes

At the spring clock change, the local clock can skip an entire range. For example, March 14, 2027 at 02:30 does not occur in `America/New_York`. Choose a time that actually exists and confirm the expected UTC result with the organizer before posting the code.

The fall change can repeat a time. November 7, 2027 at 01:30 in New York corresponds to two possible instants. The generator shows the two offsets, `-04:00` and `-05:00`. Choose the one the organizer intended. The UTC results, 05:30 and 06:30, are one hour apart. A message that looks correct on the sender’s screen can still announce the wrong instant if that offset choice is skipped.

## Diagnose a code that looks wrong

If Discord prints the angle brackets literally, check that the message contains ordinary text and that the colon separators and style letter are intact. If the displayed date is thousands of years away, check whether a program supplied a 13-digit Unix millisecond value. Discord expects seconds. The [Unix timestamp guide](/guides/unix-seconds-milliseconds/) shows how to make that conversion.

Read the [official Discord formatting reference](https://docs.discord.com/developers/reference#message-formatting) for all supported styles. The browser generator offers previews, while the actual Discord client controls the final date and relative time formatting.
