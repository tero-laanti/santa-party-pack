# Music

The TV's background music: one song per file. The file name is what the TV shows in
the corner, as it's written, so `Christmas EDM.mp3` plays as "Now playing: Christmas
EDM". Dashes and underscores read as spaces; a number in front with a dash only orders
the files (`03-christmas-metal.mp3`). Keep new songs at about -16 LUFS, like these. mp3, m4a, ogg, opus, wav and webm
all work. Drop a file in and restart the server: it writes `songs.json`, the list the TV plays from, again. Commit that file with the song, since on Slopfest nothing lists the folder.
