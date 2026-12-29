// gcc -O2 -o slowpid tests/slowpid.c; ./slowpid K pid… — робить уже запущені процеси у K разів повільнішими (0,25 мс працюють, решту стоять)
#define _GNU_SOURCE
#include <signal.h>
#include <stdlib.h>
#include <time.h>
int main(int c, char **v) { double k = atof(v[1]); long on = 250000, off = (long)(on * (k - 1)); struct timespec a = {0, on}, b = {off / 1000000000L, off % 1000000000L}; for (;;) { nanosleep(&a, 0); int any = 0; for (int i = 2; i < c; i++) any |= !kill(atoi(v[i]), SIGSTOP); if (!any) return 0; nanosleep(&b, 0); for (int i = 2; i < c; i++) kill(atoi(v[i]), SIGCONT); } }
