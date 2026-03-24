numero = int(input("Digite um numero inteiro: "))

eh_primo = True

if numero < 2:
    eh_primo = False
else:
    for divisor in range(2, numero):
        if numero % divisor == 0:
            eh_primo = False
            break

if eh_primo:
    print(f"{numero} e primo.")
else:
    print(f"{numero} nao e primo.")
