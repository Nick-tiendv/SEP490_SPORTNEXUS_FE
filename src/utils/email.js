// Cùng luật email với form Đăng ký (BE AccountRules): tối đa 254 ký tự, dạng ten@domain.tld
export const isValidEmail = (value) => {
  const email = String(value || '').trim()
  return email.length <= 254 && /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email)
}
