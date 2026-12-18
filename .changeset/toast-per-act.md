---
"@slotform/ui-core": minor
"@slotform/react-ui": minor
---

A failed act's toast names the act (`subject`) and stands under the act's own id: a repeated failure of the same act replaces its toast in place, keeping one Retry, while failures of different acts each keep their own Retry, and the toast leaves once the act succeeds. Retry holds its own pending state while the act runs again (`attempt` returns the attempt's settling). `ActPlatform` adds `dismiss(id)`; `ToastOptions` add `id` and `subject`.
