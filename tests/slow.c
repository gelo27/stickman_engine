// gcc -O2 -o slow tests/slow.c && ./slow 9 node tests/jit.mjs index.html 36 — сповільнює весь процес разом із компілятором браузерного рушія (імітація телефона)
#define _GNU_SOURCE
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/wait.h>
#include <time.h>
#include <unistd.h>
int main(int c, char **v) { double k = atof(v[1]); long on = 250000, off = (long)(on * (k - 1)); pid_t p = fork(); if (!p) { execvp(v[2], v + 2); _exit(127); }
  struct timespec a = {0, on}, b = {off / 1000000000L, off % 1000000000L}; int st; for (;;) { nanosleep(&a, 0); if (waitpid(p, &st, WNOHANG) == p) return WEXITSTATUS(st); kill(p, SIGSTOP); nanosleep(&b, 0); kill(p, SIGCONT); } }
