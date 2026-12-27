# tools/trailer: how the portfolio trailer and cards were made

Copy this folder to an empty working folder outside iCloud and run there (needs Google Chrome and Xcode's command line tools; about 2 GB of space).

    node capture.js <project folder> open,spin,stack,...   records shots of the real game (two at a time; names in the file)
    node art.js <project folder>                           exports the fruit, kittens and icons
    node music.js                                          the tune (120 beats a minute)
    node mix.js                                            game sound + tune -> mix.wav
    node compose.js sheet 1,5,10                           a contact sheet of some seconds
    node compose.js all                                    every picture of the trailer
    swiftc -O enc.swift -o enc && ./enc out 3360 1920 1080 60 mix.wav trailer.mp4 12000000
    node cards.js                                          the portfolio cards, thumbnail and cover
