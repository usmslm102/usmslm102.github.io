---
title: "Git - Cheat Sheet"
description: "39 git commands worth keeping close, from the first commit to remotes, branches, and tags."
pubDate: "2019-12-10"
updatedDate: "2019-12-12"
category: "Git"
---

## What is git?

> Git is a free and open source distributed version control system designed to handle everything from small to very large projects with speed and efficiency.

## Basic commands

1. Initialize local git repository\
   `git init`
2. Check files to commit and branch name\
   `git status`
3. Add files to staging area\
   `git add FileName.txt`
4. Add all modified and new files to staging area\
   `git add --all`
5. Add all files of directory to staging area\
   `git add folder/`
6. Commit changes to local repository\
   `git commit -m "Message to commit"`
7. History of commits\
   `git log`
8. Get help for any command\
   `git help <Command>`
9. Set global user name\
   `git config --global user.name "Name"`
10. Show un-staged differences since last commit\
    `git diff`
11. View staged differences\
    `git diff --staged`

## Undo and amend

12. Un-stage files. HEAD refers to last commit\
    `git reset HEAD FileName`
13. Blow away all changes to a file since last commit\
    `git checkout -- FileName`
14. Skip staging and commit changes from all tracked files. This doesn’t add new (untracked) files\
    `git commit -a -m "Modify readme"`
15. Reset into staging and move to commit before ‘HEAD’\
    `git reset --soft HEAD^`
16. Add to the last commit with new commit message\
    `git commit --amend -m "New Message"`
17. Undo last commit and all changes\
    `git reset --hard HEAD^`
18. Undo last 2 commits and all changes\
    `git reset --hard HEAD^^`

## Remotes

19. Add a remote\
    `git remote add <name> <address>`, e.g. `git remote add origin https://giturl`
20. Show remote repositories\
    `git remote -v`
21. Push to remotes\
    `git push -u <name> <branch>`, e.g. `git push -u origin master`
22. Remove remote\
    `git remote rm <name>`
23. Clone remote repository\
    `git clone <address>`

## Branches

24. Create branch\
    `git branch <branch name>`
25. Create and checkout branch\
    `git checkout -b <branch name>`
26. List available branches\
    `git branch`
27. List remote available branches\
    `git branch -r`
28. Switching between branches\
    `git checkout <branch name>`
29. Merge 2 branches\
    `git merge <branch name>`
30. Delete branch\
    `git branch -d <branch name>`
31. Force delete branch\
    `git branch -D <branch name>`
32. Get remote changes\
    `git pull`, which does two things:
    - get the remote changes to local remote branch\
      `git fetch`
    - merge local remote branch changes to local branch\
      `git merge origin/<branch name>`
33. Shows branches alignments\
    `git remote show origin`
34. Remove remote branch\
    `git push origin :<branch name>`
35. To clean up deleted remote branches\
    `git remote prune origin`

## Tags

36. List all tags\
    `git tag`
37. Create tag\
    `git tag -a <Tag Name> -m "Tag message"`
38. Push new tags to remote\
    `git push --tags`
39. Revert to existing tag\
    `git checkout <tag name>`

What’s your favorite git command? [Tell me about it](/contact/) ❤
