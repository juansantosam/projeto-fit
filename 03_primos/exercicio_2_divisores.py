numero = int(input("Digite um numero inteiro: "))

if numero < 2:
    print(f"{numero} nao e primo.")
elif numero == 2:
    print("2 e primo.")
else:
    divisores = []

    for divisor in range(2, numero):
        if numero % divisor == 0:
            divisores.append(divisor)

    if len(divisores) == 0:
        print(f"{numero} e primo.")
    else:
        print(f"{numero} nao e primo.")
        print(f"Ele e divisivel por: {divisores}")
