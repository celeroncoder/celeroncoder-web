---
title: Functions in Memory Stack
slug: how-functions-work-in-memory
date: 2022-09-19T11:30:00.000Z
updated: 2026-06-21T15:35:00.154Z
excerpt: Understanding how functions work in memory - the call stack and execution flow. Learn about function loading, execution, and stack behavior.
description: Deep dive into how functions are stored and executed in memory using the call stack. Visual explanation of function behavior.
seoTitle: How Functions Work In Memory - Stack Explained
readTime: "3"
tags: []
---

Checkout my [twitter thread](https://twitter.com/CeleronCoder/status/1571901815616344065?s=20&t=E-hfi73IIAME8elLkWJ_iw) explaining how functions work in memory (stack).

Things to keep in mind to understand functions behavior

- When a function is called, it gets in the stack, and stays there until its execution.
- When the function completes executions, it gets off the stack and returns to the program flow.

Here's a program with a main function that call some other functions and that function call some other function. As they get called, they are loaded into the memory stack.

![initial-stack](/posts/how-functions-work-in-memory/initial-stack.png)

When the function, completes execution the functions gets off the stack and the program returns to the previous program flow, aka to the previous function that called that function.

![function-getting-off-stack](/posts/how-functions-work-in-memory/function-getting-off-stack.png)

![program-flow](/posts/how-functions-work-in-memory/program-flow.webp)

When there is nothing left in the stack, even the main function that is loaded by default, gets off the stack, the program finishes execution.\
em

![empty-stack](/posts/how-functions-work-in-memory/empty-stack.webp)

### **Takeaways**

- When the function is called, it is loaded on the stack with its arguments.
- When it completes execution, it gets off the stack and the program returns to its previous program flow.

> If "A" function calls "B" function, "A" function will remain in the stack (and in scope also) until the "B" function returns. It means that not only the currently executing function remains in the function but also all the parent function that called it.
